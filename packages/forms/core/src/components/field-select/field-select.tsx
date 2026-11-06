import { createPopper, detectOverflow, Instance, Modifier, Placement } from "@popperjs/core";
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useDictation } from "../../hooks/use-dictation";
import { IOptionValue } from "../../models/field";
import { buildClasses } from "../../utils/class-names";
import { getIssueClass } from "../../utils/issue-class";
import { toDigits } from "../../utils/number-words";
import { getMarginStyle, getPaddingStyle, IFMargin, IFPadding, FMarginSize, FPaddingSize } from "../../utils/spacing";
import { RuleIssueSeverity } from "../../validation/rule-issue";

import { FButton } from "../button";
import { FFieldControl } from "../field-control";
import { IFieldInputComponent, FFieldInput } from "../field-input";

import { getMenuRoom } from "./menu-room";

/** Specifies how a selected value/description option is displayed: just the value, the value and description concatenated, or just the description. */
/** The chosen value's font sizes, largest (1) to smallest (6). */
export type FSelectFontSize = "1" | "2" | "3" | "4" | "5" | "6";
export type FSelectFormat = "valueOnly" | "valueAndDescription" | "descriptionOnly";
export type FSelectTextAlignment = "start" | "center" | "end";

const eventListenerOptions = { passive: true, capture: true };

/** The number of matching options rendered at once when a select does not ask for another; the rest are reached by searching. */
const defaultMaxVisibleItems = 50;

/** The most options a list shows without a search box; a longer one offers to search. */
const searchThreshold = 20;

/** No selection: an option field always holds a pair, so clearing it holds one with neither half filled in. */
const emptySelection: IOptionValue = { value: "", description: "" };

/** Space kept between the menu and the window's edge, in pixels. */
const menuEdgeGap = 8;

/** Bootstrap's small breakpoint; under it, a phone gets the menu as a full-screen sheet. */
const phoneQuery = "(max-width: 575.98px)";

/** Opens the menu on the side of its box with more room, and holds it to that room; its list scrolls inside. */
const fitToRoom: Partial<Modifier<"fitToRoom", Record<string, never>>> = {
    name: "fitToRoom",
    enabled: true,
    phase: "main",
    fn: ({ state }) => {
        // the box's distance from the window's edges, less the gap; measured against the menu's boundary, the window,
        // rather than the box's, the form that scrolls
        const overflow = detectOverflow(state, { altBoundary: true, elementContext: "reference", padding: menuEdgeGap });
        const room = getMenuRoom(-overflow.top, -overflow.bottom, state.rects.popper.height);
        const placement: Placement = `${room.side}-start`;

        state.elements.popper.style.setProperty("--f-select-menu-room", `${room.height}px`);

        // popper runs its steps again for the new side
        if (state.placement !== placement) {
            state.placement = placement;
            state.reset = true;
        }
    }
};

/** Resolves the display text for the current selection according to the given format. */
function formatSelectedText(option: IOptionValue, format: FSelectFormat): string {
    if (format === "descriptionOnly") {
        return option.description;
    }

    return format === "valueOnly" ? option.value : getOptionText(option);
}

/** Resolves the text for an option in the dropdown menu, which always shows both the value and description. */
function getOptionText(option: IOptionValue): string {
    return `${option.value} - ${option.description}`;
}

/** An option field always holds a value/description pair, so a pair with neither half filled in is no selection at all. */
function hasSelection(option: IOptionValue): boolean {
    return !!option.value || !!option.description;
}

function isSelected(option: IOptionValue, value: IOptionValue | IOptionValue[] | undefined): boolean {
    if (!value) {
        return false;
    }

    return Array.isArray(value) ? value.some(selected => selected.value === option.value) : value.value === option.value;
}

/** Whether the words are the option's code; a numbered code is read by its value, so "1" is "01". */
function isCode(option: IOptionValue, words: string): boolean {
    const code = normalize(option.value);
    return code === words || (/^\d+$/.test(code) && /^\d+$/.test(words) && Number(code) === Number(words));
}

/** Lower case, punctuation as spaces and number words as digits, so "Front-to-rear." reads as "front to rear" and "one" as "1". */
function normalize(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").map(word => toDigits(word)).join(" ");
}

/** The one option among those given, read by its code; none when they are not all the same code. */
function only(options: ReadonlyArray<IOptionValue>): IOptionValue | undefined {
    return options.length > 0 && options.every(option => option.value === options[0].value) ? options[0] : undefined;
}

/** Finds the option spoken words mean: the one whose code or description they are, else the only one whose description holds every word; none when it is not clear which. */
function matchOption(options: ReadonlyArray<IOptionValue>, spoken: string): IOptionValue | undefined {
    const words = normalize(spoken);

    if (!words) {
        return undefined;
    }

    const exact = options.filter(option => isCode(option, words) || normalize(option.description) === words);

    if (exact.length > 0) {
        return only(exact);
    }

    const spokenWords = words.split(" ");
    return only(options.filter(option => {
        const described = normalize(option.description).split(" ");
        return spokenWords.every(word => described.includes(word));
    }));
}

interface IFFieldSelectProps {
    /** Disables the toggle button, preventing the menu from being opened; defaults to false. */
    readonly disabled?: boolean;
    /** The size of the chosen value's font; defaults to the box's own size. The menu keeps its own. */
    readonly fontSize?: FSelectFontSize;
    /** Controls how the selected option's text is displayed; defaults to `"valueAndDescription"`. The dropdown menu always shows the value and description. */
    readonly format?: FSelectFormat;
    /** The `id` attribute applied to the toggle button. */
    readonly id?: string;
    /** The worst issue validation found on the field, drawn around the toggle: an error red, a warning amber. */
    readonly issueSeverity?: RuleIssueSeverity;
    /** The margin applied to the toggle button. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** The number of matching options shown at once, the rest being reached by searching; defaults to 50. */
    readonly maxVisibleItems?: number;
    /** The heading over the menu where it fills a phone's screen, beside its close button; defaults to none. */
    readonly menuTitle?: string;
    /** Whether more than one option can be selected at a time; defaults to false. When true, `value`/`onChange` deal in arrays. */
    readonly multiple?: boolean;
    /** The selectable options, or a function that asynchronously loads them for `parentValue` when the menu is opened. */
    readonly options: IOptionValue[] | ((parentValue?: string) => Promise<IOptionValue[]>);
    /** The padding inside the toggle; defaults to a text box's `{ start: 8, top: 16, end: 8, bottom: 4 }`. A bare size applies to all four sides. */
    readonly padding?: FPaddingSize | IFPadding;
    /** The parent option's value a dependent list hangs off; a change reloads the list. */
    readonly parentValue?: string;
    /** A hint shown while nothing is selected, e.g. "Select a make first"; defaults to none. */
    readonly placeholder?: string;
    /** Offers a search box, filtering by value and description, once the list holds more than 20 options; defaults to false. */
    readonly searchable?: boolean;
    /** Keeps showing the placeholder while disabled -- for a field disabled because another field's value is missing, not because the form is read-only; defaults to false. */
    readonly showPlaceholderWhenDisabled?: boolean;
    /** Where the value sits across the box; defaults to start, lined up with a text box's. */
    readonly textAlignment?: FSelectTextAlignment;
    /** The currently selected option, or options when `multiple` is true. */
    readonly value?: IOptionValue | IOptionValue[];

    /** Called with the updated selection whenever the user selects or deselects an option. */
    onChange?: (value: IOptionValue | IOptionValue[]) => void;
}

/** A field control for selecting one or more value/description options, bound directly to a field model's value via `value`/`onChange`. */
export default function FFieldSelect({
    disabled = false,
    fontSize,
    format = "valueAndDescription",
    id,
    issueSeverity,
    margin,
    maxVisibleItems = defaultMaxVisibleItems,
    menuTitle,
    multiple = false,
    options,
    padding,
    parentValue,
    placeholder,
    searchable = false,
    showPlaceholderWhenDisabled = false,
    textAlignment = "start",
    value,
    onChange
}: IFFieldSelectProps): React.JSX.Element {
    if (Array.isArray(value) && !multiple) {
        throw new Error("multiple must be true if value is an array.");
    }

    const [isOpen, setIsOpen] = useState(false);
    const [hasOpened, setHasOpened] = useState(false);
    const [loadedOptions, setLoadedOptions] = useState<Array<IOptionValue>>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [searchTerm, setSearchTerm] = useState("");

    const toggleRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const popperRef = useRef<Instance | undefined>(undefined);
    const searchInputRef = useRef<IFieldInputComponent>(null);
    const rootRef = useRef<HTMLDivElement>(null);

    const [isPhone, setIsPhone] = useState<boolean>(() => window.matchMedia(phoneQuery).matches);
    const menuId = useId();

    useEffect(() => {
        if (!hasOpened) {
            return;
        }

        let isMounted = true;
        setIsLoading(true);
        setLoadFailed(false);

        const loadOptions = Array.isArray(options) ? Promise.resolve(options) : options(parentValue);

        loadOptions.then(resolved => {
            if (isMounted) {
                setLoadedOptions(resolved);
                setIsLoading(false);
            }
        }, error => {
            console.error("The select's options failed to load.", error);

            if (isMounted) {
                // a list loaded for another parent value is not this one's
                setLoadedOptions([]);
                setLoadFailed(true);
                setIsLoading(false);
            }
        });

        return () => { isMounted = false; };
    }, [hasOpened, loadAttempt, options, parentValue]);

    const destroyPopper = useCallback((): void => {
        if (popperRef.current) {
            popperRef.current.destroy();
            popperRef.current = undefined;
        }
    }, []);

    const closeMenu = useCallback((): void => {
        setIsOpen(current => {
            if (!current) {
                return current;
            }

            destroyPopper();
            setSearchTerm("");
            return false;
        });
    }, [destroyPopper]);

    const toggleMenu = useCallback((): void => {
        // opening again after a failed load tries it again
        if (!isOpen && loadFailed) {
            setLoadAttempt(attempt => attempt + 1);
        }

        setHasOpened(true);
        setIsOpen(current => !current);
    }, [isOpen, loadFailed]);

    /** Closes the menu and hands focus back to its box, for Escape and the sheet's X. */
    const dismissMenu = (): void => {
        closeMenu();
        toggleRef.current?.querySelector("button")?.focus();
    };

    // a desktop menu hangs off its box, placed by popper; a phone's fills the screen and needs none
    useEffect(() => {
        if (!isOpen || !toggleRef.current || !menuRef.current) {
            return;
        }

        if (isPhone) {
            // the sheet takes focus so Escape reaches it, but not its search, which would raise the keyboard over the list
            menuRef.current.focus();
            return;
        }

        popperRef.current = createPopper(toggleRef.current, menuRef.current, {
            modifiers: [{ name: "flip", enabled: false }, fitToRoom],
            placement: "bottom-start"
        });
        popperRef.current.update();

        return destroyPopper;
    }, [isOpen]);

    // a short list is read at a glance; a longer one, or one dictation opened searched for what was said, offers to search
    const showsSearch = searchable && (loadedOptions.length > searchThreshold || searchTerm !== "");

    // the cursor goes to the search once it shows, which is after a long list loads; not on a phone, where it would
    // raise the keyboard over the list
    useEffect(() => {
        if (isOpen && showsSearch && !isPhone) {
            requestAnimationFrame(() => searchInputRef.current?.focus());
        }
    }, [isOpen, isPhone, showsSearch]);

    // follows the window across the phone breakpoint; a menu opened on one side is not redrawn for the other
    useEffect(() => {
        const media = window.matchMedia(phoneQuery);
        const onChange = (): void => {
            setIsPhone(media.matches);
            closeMenu();
        };

        media.addEventListener("change", onChange);
        return () => media.removeEventListener("change", onChange);
    }, [closeMenu]);

    // close the menu on an outside click/focus
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const processEventTarget = (target: EventTarget): void => {
            if (menuRef.current && toggleRef.current && !menuRef.current.contains(target as Node) && !toggleRef.current.contains(target as Node)) {
                closeMenu();
            }
        };

        const onDocumentClick = (event: MouseEvent): void => { if (event.target) { processEventTarget(event.target); } };
        const onFocusIn = (event: FocusEvent): void => { if (event.target) { processEventTarget(event.target); } };

        document.addEventListener("click", onDocumentClick, eventListenerOptions);
        document.addEventListener("focusin", onFocusIn, eventListenerOptions);

        return () => {
            document.removeEventListener("click", onDocumentClick, eventListenerOptions);
            document.removeEventListener("focusin", onFocusIn, eventListenerOptions);
        };
    }, [closeMenu, isOpen]);

    const filteredOptions = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();

        if (!searchable || !query) {
            return loadedOptions;
        }

        return loadedOptions.filter(option =>
            option.value.toLowerCase().includes(query) || option.description.toLowerCase().includes(query));
    }, [loadedOptions, searchable, searchTerm]);

    // trimmed, since a value list can run to thousands; the menu is narrowed by searching
    const visibleOptions = useMemo(() => filteredOptions.slice(0, maxVisibleItems), [filteredOptions, maxVisibleItems]);

    // read off `value`, so the toggle shows before the list loads and for a code no longer listed
    const selectedOptions = useMemo(
        () => (value ? (Array.isArray(value) ? value : [value]) : []).filter(hasSelection),
        [value]);

    // a single box with something chosen offers to clear it, though not while searching or before its list is in
    const canClear = !multiple && selectedOptions.length > 0 && searchTerm === "" && !isLoading && !loadFailed;

    const title = selectedOptions.length === 0
        ? (disabled && !showPlaceholderWhenDisabled ? "" : placeholder)
        : selectedOptions.length === 1
            ? formatSelectedText(selectedOptions[0], format)
            : `${selectedOptions.length} selected`;

    const handleSelect = (option: IOptionValue): void => {
        if (multiple) {
            const current = Array.isArray(value) ? value : [];
            const updated = isSelected(option, value) ? current.filter(selected => selected.value !== option.value) : [...current, option];
            onChange?.(updated);
        } else {
            onChange?.(option);
            closeMenu();
        }
    };

    const takesDictation = !disabled && !!id;

    // a clear match is chosen; anything else opens the list searched for what was said, for the officer to pick
    useDictation(rootRef, takesDictation, async text => {
        if (text === undefined) {
            onChange?.(multiple ? [] : emptySelection);
            return true;
        }

        // a box named with nothing after it needs a value, rather than its list opened on nothing
        if (!text) {
            return false;
        }

        try {
            const match = matchOption(Array.isArray(options) ? options : await options(parentValue), text);

            if (match) {
                handleSelect(match);
            } else {
                setHasOpened(true);
                setIsOpen(true);
                setSearchTerm(text);
            }

            return true;
        } catch {
            return false;
        }
    });

    const toggleStyle = getMarginStyle(undefined, margin);
    // a text box's padding, so the two boxes' values line up
    const valueStyle = getPaddingStyle({ start: 8, top: 16, end: 8, bottom: 4 }, padding);

    const menu = (
        <div
            ref={menuRef}
            id={menuId}
            aria-label={isPhone ? menuTitle : undefined}
            className={buildClasses("f-field-select__dropdown-menu dropdown-menu show p-0", isPhone ? "f-field-select__dropdown-menu--sheet" : "")}
            role={isPhone ? "dialog" : undefined}
            style={{ margin: 0 }}
            tabIndex={-1}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => { if (event.key === "Escape") { dismissMenu(); } }}
        >
            {isPhone && (
                <div className="f-field-select__sheet-header">
                    <span className="f-field-select__sheet-title">{menuTitle}</span>
                    <button type="button" className="btn-close" aria-label="Close" onClick={dismissMenu} />
                </div>
            )}
            {showsSearch && (
                <div className="f-field-select__search">
                    <FFieldControl margin={10}>
                        <FFieldInput
                            ref={searchInputRef}
                            id={id ? `${id}-search` : undefined}
                            autocomplete="off"
                            dictation={false}
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={value => setSearchTerm(value as string)}
                        />
                    </FFieldControl>
                </div>
            )}
            <div className="f-field-select__options">
                {canClear && (
                    <a
                        href="#"
                        className="f-field-select__dropdown-item f-field-select__dropdown-item--clear dropdown-item text-muted"
                        onClick={(event) => { event.preventDefault(); onChange?.(emptySelection); closeMenu(); }}
                    >
                        None
                    </a>
                )}
                {isLoading ? (
                    <small className="text-muted fst-italic px-2">Loading...</small>
                ) : loadFailed ? (
                    <div className="f-field-select__load-failed">
                        <small className="text-danger">Couldn't load options.</small>
                        <FButton variant="outline-secondary" size="small" text="Try again" onClick={() => setLoadAttempt(attempt => attempt + 1)} />
                    </div>
                ) : visibleOptions.length > 0 ? (
                    visibleOptions.map((option, index) => (
                        <a
                            // the index is in the key since a list may repeat a code; items hold no state
                            key={`${index}-${option.value}`}
                            href="#"
                            className="f-field-select__dropdown-item dropdown-item d-flex align-items-center"
                            onClick={(event) => { event.preventDefault(); handleSelect(option); }}
                        >
                            {isSelected(option, value) && <i className="f-field-select__check bi-check-lg" />}
                            <span>{getOptionText(option)}</span>
                        </a>
                    ))
                ) : (
                    <small className="text-muted fst-italic px-2">No results found</small>
                )}
            </div>
            {!isLoading && filteredOptions.length > visibleOptions.length && (
                <small className="f-field-select__more d-block border-top text-muted fst-italic px-2 py-1">
                    Showing {visibleOptions.length} of {filteredOptions.length} &mdash; refine your search to see more.
                </small>
            )}
        </div>
    );

    return (
        <div ref={rootRef} className="f-field-select" data-dictation-target={takesDictation ? id : undefined}>
            <div ref={toggleRef} className={isOpen ? "show" : ""} style={toggleStyle}>
                <FButton
                    id={id}
                    type="button"
                    className={buildClasses("f-field-select__toggle form-select", getIssueClass(issueSeverity), "rounded-0")}
                    controls={menuId}
                    disabled={disabled}
                    expanded={isOpen}
                    variant="none"
                    onClick={toggleMenu}
                >
                    <span className={buildClasses("f-field-select__value", `text-${textAlignment}`, fontSize ? `f-field-select__value--size-${fontSize}` : "", selectedOptions.length === 0 ? "text-muted f-field-select__placeholder" : "fw-bold")} style={valueStyle}>{title}</span>
                    {!disabled && <i className="f-field-select__caret bi-caret-down-fill" />}
                </FButton>
            </div>
            {/* at the end of the document, out of reach of a form that scrolls and of the page's zoom */}
            {isOpen && createPortal(menu, document.body)}
        </div>
    );
}
