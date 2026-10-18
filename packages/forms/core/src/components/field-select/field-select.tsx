import { createPopper, Instance, Options, Placement } from "@popperjs/core";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { FButton } from "../button";
import FFieldControl from "../field-control/field-control";
import FFieldInput, { IFieldInputComponent } from "../field-input/field-input";
import { useDictation } from "../../hooks/use-dictation";
import { IOptionValue } from "../../models/field";

import { RuleIssueSeverity } from "../../validation/rule-issue";
import { buildClasses } from "../../utils/class-names";
import { getIssueClass } from "../../utils/issue-class";
import { getMarginStyle, getPaddingStyle, FMarginSize, FPaddingSize, IFMargin, IFPadding } from "../../utils/spacing";

export type { Placement };

/** Specifies how a selected value/description option is displayed: just the value, the value and description concatenated, or just the description. */
export type FSelectFormat = "valueOnly" | "valueAndDescription" | "descriptionOnly";

const eventListenerOptions = { passive: true, capture: true };

/** The number of matching options rendered at once when a select does not ask for another; the rest are reached by searching. */
const defaultMaxVisibleItems = 50;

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

/** Lower case, with punctuation as spaces, so "Front-to-rear." reads as "front to rear". */
function normalize(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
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

    const exact = options.filter(option => normalize(option.value) === words || normalize(option.description) === words);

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
    /** Disables the toggle button, preventing the menu from being opened. Default false. */
    readonly disabled?: boolean;
    /** Controls how the selected option's text is displayed; the dropdown menu always shows the value and description. The default is `"valueAndDescription"`. */
    readonly format?: FSelectFormat;
    /** The `id` attribute applied to the toggle button. */
    readonly id?: string;
    /** The worst issue validation found on the field, drawn around the toggle: an error red, a warning amber. */
    readonly issueSeverity?: RuleIssueSeverity;
    /** The margin applied to the toggle button. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** The number of matching options shown at once, the rest being reached by searching; default 50. */
    readonly maxVisibleItems?: number;
    /** Popper.js placement of the dropdown menu relative to the toggle button; default `"bottom-start"`. */
    readonly menuPlacement?: Placement;
    /** Whether more than one option can be selected at a time; when true, `value`/`onChange` deal in arrays. Default false. */
    readonly multiple?: boolean;
    /** The selectable options, or a function that asynchronously loads them for `parentValue` when the menu is opened. */
    readonly options: IOptionValue[] | ((parentValue?: string) => Promise<IOptionValue[]>);
    /** The padding applied to the toggle button. A bare size applies to all four sides. */
    readonly padding?: FPaddingSize | IFPadding;
    /** The parent option's value a dependent list hangs off; a change reloads the list. */
    readonly parentValue?: string;
    /** A hint shown while nothing is selected, e.g. "Select a make first"; none by default. */
    readonly placeholder?: string;
    /** Shows a search box to filter options by value/description; recommended for long option lists. Default false. */
    readonly searchable?: boolean;
    /** Keeps showing the placeholder while disabled -- for a field disabled because another field's value is missing, not because the form is read-only. Default false. */
    readonly showPlaceholderWhenDisabled?: boolean;
    /** The currently selected option, or options when `multiple` is true. */
    readonly value?: IOptionValue | IOptionValue[];

    /** Called with the updated selection whenever the user selects or deselects an option. */
    onChange?: (value: IOptionValue | IOptionValue[]) => void;
}

/** A field control for selecting one or more value/description options, bound directly to a field model's value via `value`/`onChange`. */
export default function FFieldSelect({
    disabled = false,
    format = "valueAndDescription",
    id,
    issueSeverity,
    margin,
    maxVisibleItems = defaultMaxVisibleItems,
    menuPlacement = "bottom-start",
    multiple = false,
    options,
    padding,
    parentValue,
    placeholder,
    searchable = false,
    showPlaceholderWhenDisabled = false,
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

    // create the popper instance once the menu is open and its elements exist
    useEffect(() => {
        if (!isOpen || !toggleRef.current || !menuRef.current) {
            return;
        }

        const popperOptions: Partial<Options> = { placement: menuPlacement };
        popperRef.current = createPopper(toggleRef.current, menuRef.current, popperOptions);
        popperRef.current.update();

        if (searchable) {
            requestAnimationFrame(() => searchInputRef.current?.focus());
        }

        return destroyPopper;
    }, [isOpen]);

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
            onChange?.(multiple ? [] : { value: "", description: "" });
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

    const toggleStyle: React.CSSProperties = {
        ...getMarginStyle(undefined, margin),
        ...getPaddingStyle(undefined, padding)
    };

    return (
        <div ref={rootRef} className="f-field-select" data-dictation-target={takesDictation ? id : undefined}>
            <div ref={toggleRef} className={isOpen ? "show" : ""} style={toggleStyle}>
                <FButton
                    id={id}
                    type="button"
                    className={buildClasses("f-field-select__toggle form-select", getIssueClass(issueSeverity), "rounded-0")}
                    disabled={disabled}
                    variant="none"
                    onClick={toggleMenu}
                >
                    <span className={selectedOptions.length === 0 ? "text-muted f-field-select__placeholder" : "fw-bold"}>{title}</span>
                </FButton>
            </div>
            <div
                ref={menuRef}
                className={buildClasses("f-field-select__dropdown-menu dropdown-menu dropdown-menu-stretch p-0", isOpen ? "show" : "")}
                style={{ margin: 0 }}
                tabIndex={-1}
                onClick={(event) => event.stopPropagation()}
            >
                {searchable && (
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
                                className="f-field-select__dropdown-item dropdown-item d-flex align-items-center justify-content-between"
                                onClick={(event) => { event.preventDefault(); handleSelect(option); }}
                            >
                                <span>{getOptionText(option)}</span>
                                {isSelected(option, value) && <i className="bi-check-circle-fill" />}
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
        </div>
    );
}
