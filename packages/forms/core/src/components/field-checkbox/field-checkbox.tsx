import React, { useEffect, useRef } from "react";
import { useDictation } from "../../hooks/use-dictation";
import { IFieldIssue } from "../../models/field";
import { RuleIssueSeverity } from "../../validation/rule-issue";
import { buildClasses } from "../../utils/class-names";
import { getIssueClass, getIsInvalid } from "../../utils/issue-class";
import { getMarginStyle, getPaddingStyle, FMarginSize, FPaddingSize, IFMargin, IFPadding } from "../../utils/spacing";

export type FCheckboxLabelTextCase = "uppercase" | "capitalize" | "none";
export type FCheckboxType = "checkbox" | "radio";

/** The words that tick a box, and those that untick it. */
const yesWords = ["yes", "check", "checked", "true", "on"];
const noWords = ["no", "uncheck", "unchecked", "false", "off"];

interface IFFieldCheckboxProps {
    /** The `id` attribute applied to the input, and linked to the label via `htmlFor`. */
    readonly id?: string;
    /** Whether the input is checked. Default false. */
    readonly checked?: boolean;
    /** Disables the input, preventing it from being toggled. Default false. */
    readonly disabled?: boolean;
    /** What the box asks for, said faded under it in the wizard until a check finds an issue on it. */
    readonly hints?: ReadonlyArray<string>;
    /** Renders the input in the indeterminate visual state, independent of `checked`. Default false. */
    readonly indeterminate?: boolean;
    /** What the last check found on the box, said under it; drawn only in the wizard layout, which has room for it. */
    readonly issue?: IFieldIssue;
    /** The worst issue validation found on the field: an error draws it red, a warning amber. */
    readonly issueSeverity?: RuleIssueSeverity;
    /** Text shown next to the input; ignored when `children` is given instead. */
    readonly label?: string;
    /** The margin applied to the label. A bare size applies to all four sides. */
    readonly labelMargin?: FMarginSize | IFMargin;
    /** The padding applied to the label. A bare size applies to all four sides. */
    readonly labelPadding?: FPaddingSize | IFPadding;
    /** Text casing applied to the label. Default "uppercase". */
    readonly labelTextCase?: FCheckboxLabelTextCase;
    /** The margin applied to the wrapper. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** The padding applied to the wrapper. A bare size applies to all four sides. Defaults to 0 start padding while there is no label. */
    readonly padding?: FPaddingSize | IFPadding;
    /** Renders the input as a toggle switch instead of a checkbox/radio. Default false. */
    readonly switch?: boolean;
    /** The `type` attribute applied to the input. Default "checkbox". */
    readonly type?: FCheckboxType;

    /** Called with the updated checked state whenever the user toggles the input. */
    onChange?: (checked: boolean) => void;
}

/** A checkbox, radio, or switch input with an optional label, bound directly to a field model's value via `checked`/`onChange`. */
export default function FFieldCheckbox({
    id,
    checked = false,
    disabled = false,
    hints,
    indeterminate = false,
    issue,
    issueSeverity,
    label,
    labelMargin,
    labelPadding,
    labelTextCase = "uppercase",
    margin,
    padding,
    switch: isSwitch = false,
    type = "checkbox",
    children,
    onChange
}: React.PropsWithChildren<IFFieldCheckboxProps>): React.JSX.Element {
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (inputRef.current) {
            inputRef.current.indeterminate = indeterminate;
        }
    }, [indeterminate]);

    const labelContent = children ?? label ?? "";
    const takesDictation = !disabled && !!id;

    // its name alone ticks it; a radio is chosen, never unticked, as a click can only choose it
    useDictation(inputRef, takesDictation, async text => {
        const word = text?.trim().toLowerCase().replace(/[^a-z]/g, "");
        const isChecked = text === undefined ? false : !word || yesWords.includes(word) ? true : noWords.includes(word) ? false : undefined;

        if (isChecked === undefined || (type === "radio" && !isChecked)) {
            return false;
        }

        onChange?.(isChecked);
        return true;
    });

    const wrapperStyle: React.CSSProperties = {
        ...getMarginStyle(undefined, margin),
        ...getPaddingStyle(!labelContent ? { start: 0 } : undefined, padding)
    };

    const labelStyle: React.CSSProperties = {
        ...getMarginStyle(undefined, labelMargin),
        ...getPaddingStyle(undefined, labelPadding)
    };

    return (
        <div data-field-id={id} style={wrapperStyle} className={buildClasses(
            "f-field-checkbox form-check",
            isSwitch ? "form-switch" : ""
        )}>
            <input
                ref={inputRef}
                id={id}
                data-dictation-target={takesDictation ? id : undefined}
                type={type}
                aria-invalid={getIsInvalid(issueSeverity) || undefined}
                className={buildClasses(
                    "f-field-checkbox__input",
                    "form-check-input",
                    "border-2",
                    getIssueClass(issueSeverity),
                    "rounded-0",
                    !labelContent ? "ms-0" : ""
                )}
                checked={checked}
                disabled={disabled}
                onChange={(event) => onChange?.(event.target.checked)}
            />
            {labelContent ? <label htmlFor={id} style={labelStyle} className={buildClasses(
                "f-field-checkbox__label",
                "form-check-label",
                labelTextCase === "uppercase" ? "text-uppercase" : ""
            )}>{labelContent}</label> : null}
            {issue && (
                <div className={buildClasses("f-field-checkbox__message", `f-field-checkbox__message--${issue.severity === RuleIssueSeverity.error ? "error" : "warning"}`)}>
                    {issue.message}
                </div>
            )}
            {!issue && !!hints?.length && (
                <ul className="f-field-checkbox__hints">
                    {hints.map(hint => <li key={hint} className="f-field-checkbox__hint">{hint}</li>)}
                </ul>
            )}
        </div>
    );
}
