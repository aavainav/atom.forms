import React from "react";

import { IOptionValue } from "../../models/field";
import { OptionFieldModel } from "../../models/option-field";
import { IFMargin, IFPadding, FMarginSize, FPaddingSize } from "../../utils/spacing";

import { FControlBorderEdges, FControlBorderVisibility, FControlLabelFontSize, FControlLabelFontWeight, FControlLabelTextColor, FFieldControl } from "../field-control";
import { FFieldSelect, FSelectFontSize, FSelectFormat, FSelectTextAlignment } from "../field-select";
import { FRedaction } from "../print";

interface IFSelectFieldProps {
    /** The option field the box holds. */
    readonly field: OptionFieldModel;
    /** Loads the list's options. */
    readonly load: (parentValue?: string) => Promise<Array<IOptionValue>>;
    /** Whether the box's border is drawn at all; defaults to visible. */
    readonly border?: FControlBorderVisibility;
    /** Which edges of the border are drawn; defaults to the whole border. */
    readonly borderEdges?: FControlBorderEdges;
    /** The size of the chosen value's font, largest (1) to smallest (6); defaults to the box's own size. The menu keeps its own. */
    readonly fontSize?: FSelectFontSize;
    /** How the chosen option is shown; defaults to its description. */
    readonly format?: FSelectFormat;
    /** Exact height in pixels. */
    readonly height?: number;
    /** The margin around the select inside the box. A bare size applies to all four sides. */
    readonly inputMargin?: FMarginSize | IFMargin;
    /** The padding inside the select. A bare size applies to all four sides. */
    readonly inputPadding?: FPaddingSize | IFPadding;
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
    /** The value of the option this box's list hangs off, for a list with a parent -- reaches the loader as its argument. */
    readonly parentValue?: string;
    /** Text shown while nothing is chosen. */
    readonly placeholder?: string;
    /** Whether a long list, of more than 20 options, offers a search box; defaults to true. */
    readonly searchable?: boolean;
    /** Whether the label is shown; defaults to true. False for a row inside a table that prints its column labels once, in a header row above it. */
    readonly showLabel?: boolean;
    /** Where the value sits across the box; defaults to start. */
    readonly textAlignment?: FSelectTextAlignment;
    /** Exact width in pixels. */
    readonly width?: number;

    onChange: (value: IOptionValue) => void;
}

/** A coded box bound directly to a field model, choosing from a registered value list. */
export default function FSelectField({
    field,
    load,
    border,
    borderEdges,
    fontSize,
    format = "descriptionOnly",
    height,
    inputMargin,
    inputPadding,
    label,
    labelFontSize,
    labelFontWeight,
    labelTextColor,
    margin,
    parentValue,
    placeholder,
    searchable = true,
    showLabel = true,
    textAlignment,
    width,
    onChange
}: IFSelectFieldProps): React.JSX.Element {
    // blacked out: a bar in place of the value, and no issue or hints about it
    const isRedacted = field.getIsRedacted();

    return (
        <FFieldControl border={border} width={width} height={height} margin={margin} hints={!field.getIsEnabled() || isRedacted ? undefined : field.getHints()} issue={isRedacted ? undefined : field.getIssue()} label={showLabel ? (label ?? field.label) : undefined} labelFor={field.id} labelFontSize={labelFontSize} labelFontWeight={labelFontWeight} labelTextColor={labelTextColor} borderEdges={borderEdges}>
            {isRedacted ? <FRedaction margin={inputMargin} padding={inputPadding} /> : (
                <FFieldSelect
                    id={field.id}
                    disabled={!field.getIsEnabled()}
                    fontSize={fontSize}
                    format={format}
                    issueSeverity={field.getIssueSeverity()}
                    margin={inputMargin}
                    menuTitle={label ?? field.label}
                    options={load}
                    padding={inputPadding}
                    parentValue={parentValue}
                    placeholder={placeholder}
                    searchable={searchable}
                    // a box closed only by another answer still says what it's waiting for
                    showPlaceholderWhenDisabled={field.disabledReasons!.length > 0 && field.disabledReasons!.every(reason => reason === "answer")}
                    textAlignment={textAlignment}
                    value={field.getValue()}
                    // a single select, so it never hands back a list
                    onChange={(value) => {
                        if (!Array.isArray(value)) {
                            onChange(value);
                        }
                    }}
                />
            )}
        </FFieldControl>
    );
}
