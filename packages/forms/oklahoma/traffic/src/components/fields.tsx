import React from "react";
import { IOptionValue, FControlBorderEdges, FSelectField, OptionFieldModel } from "@forms/core";

/** The width of a Y/N box, sized for the single letter the form prints in it. */
const yesNoBoxWidth = 90;

interface IYesNoBoxProps {
    /** The option field the box holds. */
    readonly field: OptionFieldModel;
    /** Loads the Y/N options; the service's `getYesNoOptions`, wrapped so the reference is stable. */
    readonly load: () => Promise<Array<IOptionValue>>;
    /** Which edges of the border are drawn; the whole border by default. */
    readonly borderEdges?: FControlBorderEdges;
    /** The label printed above the box; the field's own label by default. */
    readonly label?: string;
    /** Exact width in pixels; wide enough for the letter the form prints by default. */
    readonly width?: number;

    onChange: (value: IOptionValue) => void;
}

/** One of the form's Y/N boxes. The box shows the letter the form prints, while the menu it opens spells out YES and NO. */
export const YesNoBox = ({ field, load, borderEdges, label, width = yesNoBoxWidth, onChange }: IYesNoBoxProps): React.JSX.Element => (
    <FSelectField
        field={field}
        load={load}
        borderEdges={borderEdges}
        format="valueOnly"
        label={label}
        width={width}
        onChange={onChange}
    />
);
