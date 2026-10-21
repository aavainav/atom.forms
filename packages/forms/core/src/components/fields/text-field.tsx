import React, { useMemo } from "react";

import FFieldControl, { FControlBorderEdges, FControlBorderVisibility } from "../field-control/field-control";
import FFieldInput, { FInputType } from "../field-input/field-input";
import { IInputMask } from "../field-input/input-mask";
import { createMaskFormatter, getMaskSymbols } from "../field-input/mask-formatter";
import { FieldModel, TValueType } from "../../models/field";
import { FMarginSize, FPaddingSize, IFMargin, IFPadding } from "../../utils/spacing";

interface IFTextFieldProps {
    /** The field the box holds. */
    readonly field: FieldModel<TValueType>;
    /** Whether the box's border is drawn at all; visible by default. */
    readonly border?: FControlBorderVisibility;
    /** Which edges of the border are drawn; the whole border by default. */
    readonly borderEdges?: FControlBorderEdges;
    /** Closes the box on top of whatever the field itself says, for a box another answer on the form has made moot. */
    readonly disabled?: boolean;
    /** Exact height in pixels. */
    readonly height?: number;
    /** The margin around the input inside the box. A bare size applies to all four sides. */
    readonly inputMargin?: FMarginSize | IFMargin;
    /** The padding inside the input. A bare size applies to all four sides. */
    readonly inputPadding?: FPaddingSize | IFPadding;
    /** The label printed above the box; the field's own label by default. */
    readonly label?: string;
    /** The shape the box fills as it is typed: its punctuation written in, what does not fit refused. */
    readonly mask?: IInputMask;
    /** The maximum number of characters the box accepts; the mask's length when there is one. */
    readonly maxlength?: number;
    /** Whether the label is shown; true by default, false for a row inside a table that prints its column labels once, in a header row above it. */
    readonly showLabel?: boolean;
    /** The input type; text by default. */
    readonly type?: FInputType;
    /** Exact width in pixels. */
    readonly width?: number;

    onChange: (value: TValueType) => void;
}

/** A write-in text box bound directly to a field model -- its label, enabled state, error state and value are all read straight off it. */
export default function FTextField({ field, border, borderEdges, disabled, height, inputMargin, inputPadding, label, mask, maxlength, showLabel = true, type, width, onChange }: IFTextFieldProps): React.JSX.Element {
    const formatter = useMemo(() => mask && createMaskFormatter(mask), [mask]);

    return (
        <FFieldControl border={border} width={width} height={height} hints={field.getHints()} issue={field.getIssue()} label={showLabel ? (label ?? field.label) : undefined} labelFor={field.id} borderEdges={borderEdges}>
            <FFieldInput
                id={field.id}
                type={type}
                disabled={disabled || !field.getIsEnabled()}
                issueSeverity={field.getIssueSeverity()}
                margin={inputMargin}
                formatter={formatter}
                inputMode={mask?.inputMode}
                maxlength={maxlength ?? mask?.pattern.length}
                padding={inputPadding}
                symbols={mask && getMaskSymbols(mask)}
                value={field.getValue()}
                onChange={onChange}
            />
        </FFieldControl>
    );
}
