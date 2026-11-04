import React from "react";

import { StringFieldModel } from "../../models/string-field";
import { IFMargin, FMarginSize } from "../../utils/spacing";

import { FControlBorderEdges, FControlBorderVisibility, FControlLabelFontWeight, FControlLabelTextColor, FFieldControl } from "../field-control";
import { FFieldTextArea } from "../field-textarea";

interface IFTextAreaFieldProps {
    /** The field the box holds. */
    readonly field: StringFieldModel;
    /** Whether the box's border is drawn at all; defaults to visible. */
    readonly border?: FControlBorderVisibility;
    /** Which edges of the border are drawn; defaults to the whole border. */
    readonly borderEdges?: FControlBorderEdges;
    /** Closes the box on top of whatever the field itself says. */
    readonly disabled?: boolean;
    /** Exact height in pixels; the text area fills it. */
    readonly height?: number;
    /** The label printed above the box; defaults to the field's own label. */
    readonly label?: string;
    /** How heavy the label is drawn; defaults to normal. */
    readonly labelFontWeight?: FControlLabelFontWeight;
    /** The colour of the label, from the form's palette; defaults to the page's text colour. A box on a black band takes white. */
    readonly labelTextColor?: FControlLabelTextColor;
    /** The margin around the box, outside its border. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** The maximum number of characters the box accepts. */
    readonly maxlength?: number;
    /** How many lines tall the text area is where the box isn't given a height, as in the wizard; defaults to 3. */
    readonly rows?: number;
    /** Whether the label is shown; defaults to true. */
    readonly showLabel?: boolean;
    /** Exact width in pixels. */
    readonly width?: number;

    onChange: (value: string) => void;
}

/** A write-in box of several lines bound directly to a field model, for text told in sentences and paragraphs, such as a narrative. */
export default function FTextAreaField({ field, border, borderEdges, disabled, height, label, labelFontWeight, labelTextColor, margin, maxlength, rows, showLabel = true, width, onChange }: IFTextAreaFieldProps): React.JSX.Element {
    return (
        <FFieldControl border={border} width={width} height={height} margin={margin} hints={disabled || !field.getIsEnabled() ? undefined : field.getHints()} issue={field.getIssue()} label={showLabel ? (label ?? field.label) : undefined} labelFor={field.id} labelFontWeight={labelFontWeight} labelTextColor={labelTextColor} borderEdges={borderEdges}>
            <FFieldTextArea
                id={field.id}
                disabled={disabled || !field.getIsEnabled()}
                issueSeverity={field.getIssueSeverity()}
                label={showLabel ? undefined : (label ?? field.label)}
                maxlength={maxlength}
                rows={rows}
                value={String(field.getValue())}
                onChange={onChange}
            />
        </FFieldControl>
    );
}
