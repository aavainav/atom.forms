import React from "react";

import { StringFieldModel } from "../../models/string-field";
import { IFMargin, FMarginSize } from "../../utils/spacing";

import { FControlBorderEdges, FControlBorderVisibility, FControlLabelFontSize, FControlLabelFontWeight, FControlLabelTextColor, FFieldControl } from "../field-control";
import { FFieldTextArea, FTextAreaFontSize } from "../field-textarea";
import { FRedaction } from "../print";

interface IFTextAreaFieldProps {
    /** The field the box holds. */
    readonly field: StringFieldModel;
    /** Whether the box's border is drawn at all; defaults to visible. */
    readonly border?: FControlBorderVisibility;
    /** Which edges of the border are drawn; defaults to the whole border. */
    readonly borderEdges?: FControlBorderEdges;
    /** The size of the text's font, largest (1) to smallest (6); defaults to the text area's own size. */
    readonly fontSize?: FTextAreaFontSize;
    /** Exact height in pixels; the text area fills it. */
    readonly height?: number;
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
export default function FTextAreaField({ field, border, borderEdges, fontSize, height, label, labelFontSize, labelFontWeight, labelTextColor, margin, maxlength, rows, showLabel = true, width, onChange }: IFTextAreaFieldProps): React.JSX.Element {
    // blacked out: a bar in place of the value, and no issue or hints about it
    const isRedacted = field.getIsRedacted();

    return (
        <FFieldControl border={border} width={width} height={height} margin={margin} hints={!field.getIsEnabled() || isRedacted ? undefined : field.getHints()} issue={isRedacted ? undefined : field.getIssue()} label={showLabel ? (label ?? field.label) : undefined} labelFor={field.id} labelFontSize={labelFontSize} labelFontWeight={labelFontWeight} labelTextColor={labelTextColor} borderEdges={borderEdges}>
            {isRedacted ? <FRedaction /> : (
                <FFieldTextArea
                    id={field.id}
                    disabled={!field.getIsEnabled()}
                    fontSize={fontSize}
                    issueSeverity={field.getIssueSeverity()}
                    label={showLabel ? undefined : (label ?? field.label)}
                    maxlength={maxlength}
                    rows={rows}
                    value={String(field.getValue())}
                    onChange={onChange}
                />
            )}
        </FFieldControl>
    );
}
