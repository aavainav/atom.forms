import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

import { useDictation } from "../../hooks/use-dictation";
import { TValueType } from "../../models/field";
import { buildClasses } from "../../utils/class-names";
import { IFilterRef, IFilterable, Filter } from "../../utils/filterable";
import { getIsInvalid, getIssueClass } from "../../utils/issue-class";
import { getMarginStyle, getPaddingStyle, IFMargin, IFPadding, FMarginSize, FPaddingSize } from "../../utils/spacing";
import { RuleIssueSeverity } from "../../validation/rule-issue";

import { FTooltip } from "../tooltip";

/** Lets go of the lookup in flight, so its answer, if it comes, is ignored. */
type CancelAsync = () => void;

export type FIconColor = "primary" | "secondary" | "success" | "info" | "warning" | "danger" | "light" | "dark";
export type FInputAutocomplete = "off" | "on";
/** The value's font sizes, largest (1) to smallest (6). */
export type FInputFontSize = "1" | "2" | "3" | "4" | "5" | "6";
export type FInputFontWeight = "normal" | "bold";
export type FInputTextAlignment = "start" | "center" | "end";
export type FInputTextCase = "uppercase" | "none";
export type FInputType = "text" | "number" | "email" | "date";

export interface IAsyncCallback<TResult = any> {
    /** The minimum number of characters before the input callback is invoked. */
    readonly minChars?: number;
    /** An optional callback that will be invoked on a successful callback operation. */
    readonly result?: (value: TResult) => void;
    input(input: string, value: TValueType): Promise<TResult>;
}

export interface IFieldInputFilterTarget<TData> {
    /** The minimum number of characters before the filter is applied to the target. */
    readonly minChars?: number;
    /** Allows preparing the input value before the filter is applied; the value returned is the input that will be passed to the current filter. */
    readonly prepare?: (input: string) => string;
    readonly target: IFilterable<TData>;
    readonly filter: (input: string, value: TValueType, data: TData) => boolean;
}

export interface IFieldInputComponent {
    focus(): void;
}

export interface IFormatOptions {
    readonly partial: boolean;
}

/** The input as it stood before the last keystroke, put back when the formatter refuses what was typed. */
interface IFormatState {
    /** What the input held. */
    readonly oldInput: string;
    /** Where the selection began, or null when the input had none. */
    readonly oldSelectionStart: number | null;
    /** Where the selection ended, or null when the input had none. */
    readonly oldSelectionEnd: number | null;
}

export interface IInputFormatter {
    (value: string, options: IFormatOptions): string | undefined;
}

export interface IValueConverter {
    readonly toPropertyValue?: (value: string) => TValueType;
    readonly fromPropertyValue?: (value: TValueType) => string;
}

const defaultMinChars = 3;

function isSymbol(char: string, symbols: string[]): boolean {
    return symbols.indexOf(char) > -1;
}

function isAlphanumericKey(key: string): boolean {
    const value = key.length === 1 ? key.charCodeAt(0) : 0;
    return (value >= 65 && value <= 90) || (value >= 97 && value <= 122);
}

function isNumericKey(key: string): boolean {
    const value = key.length === 1 ? key.charCodeAt(0) : 0;
    return value >= 48 && value <= 57;
}

function isValidKey(key: string, alphanumeric: boolean, number: boolean, symbols: string[]): boolean {
    if (number && alphanumeric && !symbols.length) {
        return true;
    }

    return isSymbol(key, symbols) || (number && isNumericKey(key)) || (alphanumeric && isAlphanumericKey(key));
}

function advanceCaret(target: HTMLInputElement, symbols: string[]): void {
    if (target.selectionStart === target.selectionEnd) {
        let index = target.selectionStart || 0;
        while (index < target.value.length - 1 && isSymbol(target.value[index + 1], symbols)) {
            index++;
        }

        target.setSelectionRange(index, index);
    }
}

function formatValue(value: string, partial: boolean, formatter: IInputFormatter | undefined): string {
    return formatter ? formatter(value, { partial }) || value : value;
}

function getInputValue(value: TValueType | undefined, converter: IValueConverter | undefined, formatter: IInputFormatter | undefined): string {
    let input = "";

    if (value !== undefined && value !== null) {
        if (converter?.fromPropertyValue) {
            input = converter.fromPropertyValue(value);
        }
        else if (typeof value.toString === "function") {
            input = value.toString();
        }
        else {
            throw new Error(`Invalid value type (${typeof value}), a value converter is expected.`);
        }
    }

    return formatValue(input, /* partial */ true, formatter);
}

interface IFFieldInputProps {
    /** Whether alphanumeric letters are accepted as input; defaults to true. */
    readonly alphanumeric?: boolean;
    /** Configuration for invoking an async callback (e.g. a lookup) once the input reaches the minimum number of characters. */
    readonly async?: IAsyncCallback;
    /** The browser autocomplete behavior for the input; defaults to "on". Forced to "off" while `async` is set. */
    readonly autocomplete?: FInputAutocomplete;
    /** Whether the input receives focus automatically when it mounts. */
    readonly autofocus?: boolean;
    /** Additional CSS class(es) applied to the input element. */
    readonly className?: string;
    /** Whether the input value is cleared when the input loses focus. */
    readonly clearOnBlur?: boolean;
    /** Converts between the displayed input string and the bound property value. */
    readonly converter?: IValueConverter;
    /** Whether the input takes dictation when it holds a field; defaults to true. False for a box such as a select's search. */
    readonly dictation?: boolean;
    /** Whether the input is disabled. */
    readonly disabled?: boolean;
    /** Whether a clear affordance (icon and Escape key) is enabled while the input has a value. */
    readonly enableClear?: boolean;
    /** A filterable target that is filtered using the current input value as the user types. */
    readonly filterFor?: IFieldInputFilterTarget<any>;
    /** The size of the value's font; defaults to the input's own size. */
    readonly fontSize?: FInputFontSize;
    /** The font weight applied to the input text; defaults to "bold". */
    readonly fontWeight?: FInputFontWeight;
    /** Formats the input value as the user types and again, non-partially, on blur. */
    readonly formatter?: IInputFormatter;
    /** The bootstrap icon displayed alongside the input, by its name without the `bi-` prefix, as `FIcon` takes it: `search`, not `bi-search`. */
    readonly icon?: string;
    /** The color applied to the icon. */
    readonly iconColor?: FIconColor;
    /** Tooltip text displayed for the icon. */
    readonly iconTooltip?: string;
    /** The id attribute applied to the input element. */
    readonly id?: string;
    /** The keypad a touch screen offers the input; defaults to the browser's own choice. */
    readonly inputMode?: "numeric" | "text";
    /** The worst issue validation found on the field: an error draws it red, a warning amber. */
    readonly issueSeverity?: RuleIssueSeverity;
    /** The margin applied to the input. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** The maximum value accepted by the input. */
    readonly max?: number | string;
    /** The maximum number of characters accepted by the input. */
    readonly maxlength?: number | string;
    /** Whether numeric digits are accepted as input; defaults to true. */
    readonly number?: boolean;
    /** The padding applied to the input; defaults to `{ start: 8, top: 16, end: 8, bottom: 4 }`. A bare size applies to all four sides. */
    readonly padding?: FPaddingSize | IFPadding;
    /** Placeholder text displayed when the input is empty. */
    readonly placeholder?: string;
    /** Whether the placeholder text is styled in italics. */
    readonly placeholderItalic?: boolean;
    /** Additional characters, beyond letters and digits, accepted as input. */
    readonly symbols?: string[];
    /** Where the value sits across the input; defaults to start. */
    readonly textAlignment?: FInputTextAlignment;
    /** Turns what is typed or dictated into a text input into capitals as it comes in, so the record holds it that way; defaults to none. */
    readonly textCase?: FInputTextCase;
    /** The input type attribute; defaults to "text". */
    readonly type?: FInputType;
    /** Whether the input is marked as valid. */
    readonly valid?: boolean;
    /** The bound property value displayed in the input. */
    readonly value?: TValueType;

    /** Invoked with the converted property value whenever the input value changes. */
    onChange?: (value: TValueType) => void;
    /** Invoked when the input value is cleared. */
    onClear?: () => void;
    /** Invoked with the raw input string whenever the input value changes. */
    onInput?: (input: string) => void;
    /** Invoked on key down, after the Escape-to-clear behavior is handled. */
    onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
    /** Invoked on key press, after keys disallowed by `alphanumeric`/`number`/`symbols` are rejected. */
    onKeyPress?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
    /** Invoked on key up. */
    onKeyUp?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
    /** Invoked with the result of the `async` callback. */
    onResult?: (result: any) => void;
}

const FFieldInput = forwardRef<IFieldInputComponent, IFFieldInputProps>(function FFieldInput({
    alphanumeric = true,
    async,
    autocomplete = "on",
    autofocus = false,
    className,
    clearOnBlur = false,
    converter,
    dictation = true,
    disabled = false,
    enableClear = false,
    filterFor,
    fontSize,
    fontWeight = "bold",
    formatter,
    icon,
    iconColor,
    iconTooltip,
    id,
    inputMode,
    issueSeverity,
    margin,
    max,
    maxlength,
    number = true,
    padding,
    placeholder,
    placeholderItalic = false,
    symbols = [],
    textAlignment = "start",
    textCase = "none",
    type = "text",
    valid = false,
    value,
    onChange,
    onClear,
    onInput,
    onKeyDown,
    onKeyPress,
    onKeyUp,
    onResult,
}, ref) {
    const [displayValue, setDisplayValue] = useState<string>(() => getInputValue(value, converter, formatter));
    const displayValueRef = useRef(displayValue);
    displayValueRef.current = displayValue;

    const inputRef = useRef<HTMLInputElement>(null);
    const formatStateRef = useRef<IFormatState>({ oldInput: "", oldSelectionStart: null, oldSelectionEnd: null });
    const cancelAsyncRef = useRef<CancelAsync>(() => {});
    const filterRef = useRef<IFilterRef<any> | undefined>(undefined);

    useImperativeHandle(ref, () => ({
        focus: () => inputRef.current?.focus()
    }), []);

    // the displayed value follows the bound value when it changes from outside, set as it renders rather than a commit later
    const [boundValue, setBoundValue] = useState(value);

    if (boundValue !== value) {
        setBoundValue(value);
        setDisplayValue(getInputValue(value, converter, formatter));
    }

    // remove any filter applied to the filter target when unmounting or when the target itself changes
    useEffect(() => {
        return () => {
            filterRef.current?.remove();
            filterRef.current = undefined;
        };
    }, [filterFor]);

    const applyFilter = useCallback((input: string, propertyValue: TValueType): void => {
        if (!filterFor) {
            return;
        }

        const removeFilter = () => {
            if (filterRef.current) {
                filterRef.current.remove();
                filterRef.current = undefined;
            }
        };

        if (input && (!filterFor.minChars || input.length >= filterFor.minChars)) {
            const preparedInput = filterFor.prepare?.(input) || input;

            setTimeout(() => {
                if (!preparedInput) {
                    removeFilter();
                    return;
                }

                const predicate: Filter<any> = (data) => filterFor.filter(preparedInput, propertyValue, data);

                if (filterRef.current) {
                    filterRef.current.replace(predicate);
                }
                else {
                    filterRef.current = filterFor.target.applyFilter(predicate);
                }
            }, 0);
        }
        else {
            removeFilter();
        }
    }, [filterFor]);

    const commitInput = useCallback((input: string): void => {
        if (displayValueRef.current === input) {
            return;
        }

        displayValueRef.current = input;
        setDisplayValue(input);

        // convert the input value to the expected property value -- this is useful when converting to a different type or when formatting needs to be removed
        const propertyValue = converter?.toPropertyValue ? converter.toPropertyValue(input) : input;

        onChange?.(propertyValue);
        onInput?.(input);

        cancelAsyncRef.current();
        applyFilter(input, propertyValue);

        if (!input) {
            onClear?.();
            return;
        }

        if (!async || input.length < (async.minChars ?? defaultMinChars)) {
            return;
        }

        const cancelPromise = new Promise<void>((resolve) => { cancelAsyncRef.current = resolve; });

        Promise.race([cancelPromise, async.input(input, propertyValue)]).then((result) => {
            if (result) {
                async.result?.(result);
                onResult?.(result);
            }
        });
    }, [applyFilter, async, converter, onChange, onClear, onInput, onResult]);

    // only a text box: a date or number has no letters, and a browser refuses to place their cursor
    const isUppercase = textCase === "uppercase" && type === "text";

    /** What was typed or spoken, in the case the box keeps. */
    const toCase = (text: string): string => isUppercase ? text.toUpperCase() : text;

    // spoken dates come later, so a date box is left out for now
    const takesDictation = dictation && !disabled && type !== "date" && !!id;

    // what was spoken is shaped as a finished typed value would be, and refused when it does not fit
    useDictation(inputRef, takesDictation, async text => {
        if (text === undefined) {
            commitInput("");
            return true;
        }

        // a box named with nothing after it needs a value
        if (!text) {
            return false;
        }

        const formatted = formatter ? formatter(toCase(text), { partial: false }) : toCase(text);
        const limit = typeof maxlength === "string" ? parseInt(maxlength, 10) : maxlength;

        if (formatted === undefined || (limit !== undefined && formatted.length > limit)) {
            return false;
        }

        commitInput(formatted);
        return true;
    });

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
        const target = event.target;

        // the cursor put back where it was, so typing mid-word doesn't jump to the end
        if (isUppercase) {
            const { selectionEnd, selectionStart } = target;
            target.value = toCase(target.value);
            target.setSelectionRange(selectionStart, selectionEnd);
        }

        if (formatter) {
            if (!target.value) {
                formatStateRef.current = { oldInput: target.value, oldSelectionStart: target.selectionStart, oldSelectionEnd: target.selectionEnd };
            }
            else {
                const result = formatter(target.value, { partial: true });

                if (result !== undefined) {
                    target.value = result;
                    advanceCaret(target, symbols);
                    formatStateRef.current = { oldInput: target.value, oldSelectionStart: target.selectionStart, oldSelectionEnd: target.selectionEnd };
                }
                else {
                    target.value = formatStateRef.current.oldInput || "";
                    target.setSelectionRange(formatStateRef.current.oldSelectionStart || 0, formatStateRef.current.oldSelectionEnd || 0);
                }
            }
        }

        commitInput(target.value);
    };

    const handleBlur = (event: React.FocusEvent<HTMLInputElement>): void => {
        if (clearOnBlur) {
            commitInput("");
            return;
        }

        if (formatter) {
            // perform a non-partial formatting check on lost focus
            const result = formatter(event.target.value, { partial: false });

            if (result !== undefined) {
                event.target.value = result;
                commitInput(result);
            }
        }
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
        if (event.key === "Escape" && enableClear) {
            commitInput("");
        }

        onKeyDown?.(event);
    };

    const handleKeyPress = (event: React.KeyboardEvent<HTMLInputElement>): void => {
        if (!isValidKey(event.key, alphanumeric, number, symbols)) {
            event.preventDefault();
        }

        onKeyPress?.(event);
    };

    const showClear = enableClear && !!displayValue;

    // a disabled, empty date renders as text, to hide the browser's own date hint
    const inputType = disabled && type === "date" && !displayValue ? "text" : type;

    const inputStyle: React.CSSProperties = {
        ...getMarginStyle(undefined, margin),
        ...getPaddingStyle({ start: 8, top: 16, end: 8, bottom: 4 }, padding)
    };

    const inputElement = (
        <input
            id={id}
            ref={inputRef}
            data-dictation-target={takesDictation ? id : undefined}
            type={inputType}
            inputMode={inputMode}
            disabled={disabled}
            aria-invalid={getIsInvalid(issueSeverity) || undefined}
            // turn autocomplete off when async
            autoComplete={async ? "off" : autocomplete}
            autoFocus={autofocus}
            placeholder={disabled ? undefined : placeholder}
            max={typeof max === "string" ? parseInt(max, 10) : max}
            maxLength={typeof maxlength === "string" ? parseInt(maxlength, 10) : maxlength}
            value={displayValue}
            style={inputStyle}
            className={buildClasses(
                "f-field-input", "form-control", "border-0", "bg-transparent", "rounded-0", `text-${textAlignment}`,
                fontSize ? `f-field-input--size-${fontSize}` : "",
                fontWeight === "bold" ? "fw-bold" : "",
                fontWeight === "normal" ? "fw-normal" : "",
                getIssueClass(issueSeverity),
                valid ? "is-valid" : "",
                placeholderItalic ? "italic" : "",
                className
            )}
            onBlur={handleBlur}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onKeyPress={handleKeyPress}
            onKeyUp={onKeyUp}
        />
    );

    if (!icon) {
        return inputElement;
    }

    const iconElement = showClear
        ? <i className="bi-x" style={{ cursor: "pointer" }} onClick={() => commitInput("")} />
        : <i className={buildClasses("bi", `bi-${icon}`, iconColor ? `text-${iconColor}` : "")} />;

    return (
        <div className="input-group form-input-group">
            {inputElement}
            <div className="input-group-append">
                <span className="input-group-text bg-transparent">
                    {iconTooltip && !showClear ? <FTooltip title={iconTooltip}>{iconElement}</FTooltip> : iconElement}
                </span>
            </div>
        </div>
    );
});

export default FFieldInput;
