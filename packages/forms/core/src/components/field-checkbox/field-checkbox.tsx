import React, { useEffect, useRef } from "react";

import { useDictation } from "../../hooks/use-dictation";
import { IFieldIssue } from "../../models/field";
import { buildClasses } from "../../utils/class-names";
import { getIsInvalid, getIssueClass } from "../../utils/issue-class";
import { getMarginStyle, getPaddingStyle, IFMargin, IFPadding, FMarginSize, FPaddingSize } from "../../utils/spacing";
import { RuleIssueSeverity } from "../../validation/rule-issue";

/** The label's font sizes, largest (1) to smallest (6). */
export type FCheckboxLabelFontSize = "1" | "2" | "3" | "4" | "5" | "6";
export type FCheckboxLabelFontWeight = "normal" | "bold";
export type FCheckboxLabelPlacement = "start" | "end" | "top" | "bottom";
export type FCheckboxLabelTextCase = "uppercase" | "capitalize" | "none";
// the form's palette; the names are the theme's $texts
export type FCheckboxLabelTextColor = "black" | "white" | "gray" | "primary" | "secondary" | "success" | "info" | "warning" | "danger";
export type FCheckboxType = "checkbox" | "radio";

/** The words that tick a box, and those that untick it. */
const yesWords = ["yes", "check", "checked", "true", "on"];
const noWords = ["no", "uncheck", "unchecked", "false", "off"];

interface IFFieldCheckboxProps {
    /** The `id` attribute applied to the input, and linked to the label via `htmlFor`. */
    readonly id?: string;
    /** Whether the input is checked; defaults to false. */
    readonly checked?: boolean;
    /** Disables the input, preventing it from being toggled; defaults to false. */
    readonly disabled?: boolean;
    /** What the box asks for, said faded under it in the wizard, below any issue. */
    readonly hints?: ReadonlyArray<string>;
    /** Renders the input in the indeterminate visual state, independent of `checked`; defaults to false. */
    readonly indeterminate?: boolean;
    /** What the last check found on the box, said under it; drawn only in the wizard layout, which has room for it. */
    readonly issue?: IFieldIssue;
    /** The worst issue validation found on the field: an error draws it red, a warning amber. */
    readonly issueSeverity?: RuleIssueSeverity;
    /** Text shown next to the input; ignored when `children` is given instead. */
    readonly label?: string;
    /** The size of the label's font, largest (1) to smallest (6); defaults to 6. */
    readonly labelFontSize?: FCheckboxLabelFontSize;
    /** How heavy the label is drawn; defaults to normal. */
    readonly labelFontWeight?: FCheckboxLabelFontWeight;
    /** The margin applied to the label. A bare size applies to all four sides. */
    readonly labelMargin?: FMarginSize | IFMargin;
    /** The padding applied to the label. A bare size applies to all four sides. */
    readonly labelPadding?: FPaddingSize | IFPadding;
    /** Which side of the box its label sits on; defaults to end. */
    readonly labelPlacement?: FCheckboxLabelPlacement;
    /** Text casing applied to the label; defaults to "uppercase". */
    readonly labelTextCase?: FCheckboxLabelTextCase;
    /** The colour of the label, from the form's palette; defaults to the page's text colour. A box on a black band takes white. */
    readonly labelTextColor?: FCheckboxLabelTextColor;
    /** The margin applied to the wrapper. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** The padding applied to the wrapper; defaults to 0 start padding while there is no label. A bare size applies to all four sides. */
    readonly padding?: FPaddingSize | IFPadding;
    /** Renders the input as a toggle switch instead of a checkbox/radio; defaults to false. */
    readonly switch?: boolean;
    /** The `type` attribute applied to the input; defaults to "checkbox". */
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
    labelFontSize,
    labelFontWeight = "normal",
    labelMargin,
    labelPadding,
    labelPlacement = "end",
    labelTextCase = "uppercase",
    labelTextColor,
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

    // the label leads for start and top, and follows for end and bottom
    const labelLeads = labelPlacement === "start" || labelPlacement === "top";

    const labelElement = labelContent ? (
        <label htmlFor={id} style={labelStyle} className={buildClasses(
            "f-field-checkbox__label",
            "form-check-label",
            labelFontSize ? `f-field-checkbox__label--size-${labelFontSize}` : "",
            labelFontWeight === "bold" ? "fw-bold" : "",
            labelTextCase === "uppercase" ? "text-uppercase" : "",
            labelTextColor ? `f-field-checkbox__label--${labelTextColor}` : ""
        )}>{labelContent}</label>
    ) : null;

    return (
        <div data-field-id={id} style={wrapperStyle} className={buildClasses(
            "f-field-checkbox form-check",
            isSwitch ? "form-switch" : "",
            labelPlacement !== "end" ? `f-field-checkbox--label-${labelPlacement}` : ""
        )}>
            {labelLeads && labelElement}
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
            {!labelLeads && labelElement}
            {issue && (
                <div className={buildClasses("f-field-checkbox__message", `f-field-checkbox__message--${issue.severity === RuleIssueSeverity.error ? "error" : "warning"}`)}>
                    {issue.message}
                </div>
            )}
            {!!hints?.length && (
                <ul className="f-field-checkbox__hints">
                    {hints.map(hint => <li key={hint} className="f-field-checkbox__hint">{hint}</li>)}
                </ul>
            )}
        </div>
    );
}
