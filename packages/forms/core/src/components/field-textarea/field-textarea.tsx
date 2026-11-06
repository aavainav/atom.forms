import React, { useRef } from "react";

import { useDictation } from "../../hooks/use-dictation";
import { buildClasses } from "../../utils/class-names";
import { getIsInvalid, getIssueClass } from "../../utils/issue-class";
import { getMarginStyle, IFMargin, FMarginSize } from "../../utils/spacing";
import { RuleIssueSeverity } from "../../validation/rule-issue";

/** The text's font sizes, largest (1) to smallest (6). */
export type FTextAreaFontSize = "1" | "2" | "3" | "4" | "5" | "6";
/** How heavy the text area's text is drawn. */
export type FTextAreaFontWeight = "normal" | "bold";

interface IFFieldTextAreaProps {
    /** Whether the text area is disabled. */
    readonly disabled?: boolean;
    /** The size of the text's font; defaults to the text area's own size. */
    readonly fontSize?: FTextAreaFontSize;
    /** How heavy the text is drawn; defaults to bold. */
    readonly fontWeight?: FTextAreaFontWeight;
    /** The id attribute applied to the text area. */
    readonly id?: string;
    /** The worst issue validation found on the field: an error draws it red, a warning amber. */
    readonly issueSeverity?: RuleIssueSeverity;
    /** Names the text area for assistive technology, since it is drawn without a visible label. */
    readonly label?: string;
    /** Sets the margin of the text area. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** The maximum number of characters accepted. */
    readonly maxlength?: number;
    /** Placeholder text displayed when the text area is empty; hidden while it is disabled, as a locked field's is. */
    readonly placeholder?: string;
    /** How many lines tall the text area is; defaults to 3. */
    readonly rows?: number;
    /** The text it holds. */
    readonly value?: string;

    /** Invoked with the text whenever it changes. */
    onChange?: (value: string) => void;
}

/** A multi-line text input. */
export default function FFieldTextArea({ disabled = false, fontSize, fontWeight = "bold", id, issueSeverity, label, margin, maxlength, placeholder, rows = 3, value, onChange }: IFFieldTextAreaProps): React.JSX.Element {
    const textAreaRef = useRef<HTMLTextAreaElement>(null);
    const takesDictation = !disabled && !!id;

    // what was spoken is added to the end, for a narrative told a sentence at a time
    useDictation(textAreaRef, takesDictation, async text => {
        // a box named with nothing after it needs a value
        if (text === "") {
            return false;
        }

        const next = text === undefined ? "" : value ? `${value} ${text}` : text;

        if (maxlength !== undefined && next.length > maxlength) {
            return false;
        }

        onChange?.(next);
        return true;
    });

    return (
        <textarea
            id={id}
            ref={textAreaRef}
            data-dictation-target={takesDictation ? id : undefined}
            aria-invalid={getIsInvalid(issueSeverity) || undefined}
            aria-label={label}
            style={getMarginStyle(undefined, margin)}
            className={buildClasses("f-field-textarea", "form-control", fontSize ? `f-field-textarea--size-${fontSize}` : "", fontWeight === "bold" ? "fw-bold" : "fw-normal", getIssueClass(issueSeverity))}
            disabled={disabled}
            maxLength={maxlength}
            placeholder={disabled ? undefined : placeholder}
            rows={rows}
            value={value}
            onChange={(event) => onChange?.(event.target.value)}
        />
    );
}
