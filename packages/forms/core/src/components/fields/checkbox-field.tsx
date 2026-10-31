import React from "react";

import { BooleanFieldModel } from "../../models/boolean-field";

import { FCheckboxType, FFieldCheckbox } from "../field-checkbox";

interface IFCheckboxFieldProps {
    /** The boolean field the box holds. */
    readonly field: BooleanFieldModel;
    /** The label printed beside the box; defaults to the field's own label. */
    readonly label?: string;
    /** Whether the box is drawn as a checkbox or a radio button; defaults to a checkbox. */
    readonly type?: FCheckboxType;

    onChange: (checked: boolean) => void;
}

/** A tick box bound directly to a field model -- its label, enabled state, error state and value are all read straight off it. */
export default function FCheckboxField({ field, label, type, onChange }: IFCheckboxFieldProps): React.JSX.Element {
    return (
        <FFieldCheckbox
            id={field.id}
            label={label ?? field.label}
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
