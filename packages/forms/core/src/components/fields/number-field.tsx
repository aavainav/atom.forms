import React from "react";

import { NumberFieldModel } from "../../models/number-field";
import { IFMargin, FMarginSize } from "../../utils/spacing";

import { FControlBorderEdges, FControlLabelFontSize, FControlLabelFontWeight, FControlLabelTextColor, FFieldControl } from "../field-control";
import { FFieldInput, FInputFontSize, FInputTextAlignment } from "../field-input";
import { FRedaction } from "../print";

interface IFNumberFieldProps {
    /** The number field the box holds; its value is written back as a number. */
    readonly field: NumberFieldModel;
    /** Which edges of the border are drawn; defaults to the whole border. */
    readonly borderEdges?: FControlBorderEdges;
    /** The size of the value's font, largest (1) to smallest (6); defaults to the input's own size. */
    readonly fontSize?: FInputFontSize;
    /** The label printed above the box; defaults to the field's own label. */
    readonly label?: string;
    /** The size of the label's font, largest (1) to smallest (6); defaults to 6. */
    readonly labelFontSize?: FControlLabelFontSize;
    /** How heavy the label is drawn; defaults to normal. */
    readonly labelFontWeight?: FControlLabelFontWeight;
    /** The colour of the label, from the form's palette; defaults to the page's text colour. A box on a black band takes white. */
    readonly labelTextColor?: FControlLabelTextColor;
    /** The margin around the box, outside its border. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** Whether the label is shown; defaults to true. False for a row inside a table that prints its column labels once, in a header row above it. */
    readonly showLabel?: boolean;
    /** Where the value sits across the box; defaults to start. */
    readonly textAlignment?: FInputTextAlignment;
    /** Exact width in pixels. */
    readonly width?: number;

    onChange: (value: number | null) => void;
}

/** A numeric write-in box bound directly to a field model. The input hands back a string, so the value is converted on the way out -- a cleared box to null. */
export default function FNumberField({ field, borderEdges, fontSize, label, labelFontSize, labelFontWeight, labelTextColor, margin, showLabel = true, textAlignment, width, onChange }: IFNumberFieldProps): React.JSX.Element {
    // blacked out: a bar in place of the value, and no issue or hints about it
    const isRedacted = field.getIsRedacted();

    return (
        <FFieldControl width={width} margin={margin} hints={field.getIsEnabled() && !isRedacted ? field.getHints() : undefined} issue={isRedacted ? undefined : field.getIssue()} label={showLabel ? (label ?? field.label) : undefined} labelFor={field.id} labelFontSize={labelFontSize} labelFontWeight={labelFontWeight} labelTextColor={labelTextColor} borderEdges={borderEdges}>
            {isRedacted ? <FRedaction /> : (
                <FFieldInput
                    id={field.id}
                    type="number"
                    disabled={!field.getIsEnabled()}
                    fontSize={fontSize}
                    issueSeverity={field.getIssueSeverity()}
                    textAlignment={textAlignment}
                    value={field.getValue() ?? ""}
                    onChange={(value) => onChange(value === "" ? null : Number(value))}
                />
            )}
        </FFieldControl>
    );
}
