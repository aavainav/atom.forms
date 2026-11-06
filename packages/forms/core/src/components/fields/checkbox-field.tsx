import React from "react";

import { BooleanFieldModel } from "../../models/boolean-field";
import { IFMargin, FMarginSize } from "../../utils/spacing";

import { FCheckboxLabelFontSize, FCheckboxLabelFontWeight, FCheckboxLabelPlacement, FCheckboxLabelTextColor, FCheckboxType, FFieldCheckbox } from "../field-checkbox";

interface IFCheckboxFieldProps {
    /** The boolean field the box holds. */
    readonly field: BooleanFieldModel;
    /** The label printed beside the box; defaults to the field's own label. */
    readonly label?: string;
    /** The size of the label's font, largest (1) to smallest (6); defaults to 6. */
    readonly labelFontSize?: FCheckboxLabelFontSize;
    /** How heavy the label is drawn; defaults to normal. */
    readonly labelFontWeight?: FCheckboxLabelFontWeight;
    /** Which side of the box its label sits on; defaults to end. */
    readonly labelPlacement?: FCheckboxLabelPlacement;
    /** The colour of the label, from the form's palette; defaults to the page's text colour. A box on a black band takes white. */
    readonly labelTextColor?: FCheckboxLabelTextColor;
    /** The margin around the box and its label. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** Whether the box is drawn as a checkbox or a radio button; defaults to a checkbox. */
    readonly type?: FCheckboxType;

    onChange: (checked: boolean) => void;
}

/** A tick box bound directly to a field model -- its label, enabled state, error state and value are all read straight off it. */
export default function FCheckboxField({ field, label, labelFontSize, labelFontWeight, labelPlacement, labelTextColor, margin, type, onChange }: IFCheckboxFieldProps): React.JSX.Element {
    return (
        <FFieldCheckbox
            id={field.id}
            label={label ?? field.label}
            labelFontSize={labelFontSize}
            labelFontWeight={labelFontWeight}
            labelPlacement={labelPlacement}
            labelTextColor={labelTextColor}
            margin={margin}
            checked={field.getValue() === true}
            disabled={!field.getIsEnabled()}
            hints={field.getIsEnabled() ? field.getHints() : undefined}
            issue={field.getIssue()}
            issueSeverity={field.getIssueSeverity()}
            type={type}
            onChange={onChange}
        />
    );
}
