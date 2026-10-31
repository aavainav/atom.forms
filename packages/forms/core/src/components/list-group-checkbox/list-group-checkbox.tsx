import React, { useId } from "react";

import { FFieldCheckbox } from "../field-checkbox";
import { FListGroupItem } from "../list-group-item";

interface IFListGroupCheckboxProps {
    /** The `id` of the row; the checkbox inside it gets one of its own, which its label points at. */
    readonly id?: string;
    /** Whether the box is ticked; defaults to false. */
    readonly checked?: boolean;
    /** Closes the row and its box, so neither can be toggled; defaults to false. */
    readonly disabled?: boolean;
    /** Draws the box half-ticked, independent of `checked`, for a row standing for a mixed set; defaults to false. */
    readonly indeterminate?: boolean;
    /** Text shown beside the box; ignored when `children` is given instead. */
    readonly label?: string;

    /** Called with the box's new state when the row or the box itself is clicked. */
    onChange?: (checked: boolean) => void;
}

/** Defines the checkbox for a list group item. */
export default function FListGroupCheckbox({
    id,
    disabled = false,
    label,
    checked = false,
    indeterminate = false,
    children,
    onChange
}: React.PropsWithChildren<IFListGroupCheckboxProps>): React.JSX.Element {
    // the row carries the id it is given; the box gets one of its own, so its label is tied to it
    const checkboxId = useId();

    return (
        <FListGroupItem id={id} disabled={disabled} href="#" preventDefault onClick={() => onChange?.(!checked)}>
            {/* disabled with the row, since the input sits on top and would still toggle */}
            <FFieldCheckbox id={checkboxId} label={label} checked={checked} disabled={disabled} indeterminate={indeterminate} onChange={onChange}>
                {children}
            </FFieldCheckbox>
        </FListGroupItem>
    );
}
