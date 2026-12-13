import React, { useMemo } from "react";

import { FormLayout } from "../../controllers/layout-controller";
import { FieldModel, TValueType } from "../../models/field";
import { StringFieldModel } from "../../models/string-field";
import { IFMargin, IFPadding, FMarginSize, FPaddingSize } from "../../utils/spacing";

import { FControlBackground, FControlBorderEdges, FControlBorderVisibility, FControlLabelFontSize, FControlLabelFontWeight, FControlLabelTextColor, FFieldControl } from "../field-control";
import { IInputMask, FFieldInput, FInputFontSize, FInputTextAlignment, FInputType } from "../field-input";
import { createMaskFormatter, getMaskSymbols } from "../field-input/mask-formatter";
import { FRedaction } from "../print";

interface IFTextFieldProps {
    /** The field the box holds. */
    readonly field: FieldModel<TValueType>;
    /** Fills the box from the form's palette, as a box on a black band is filled white; defaults to none, the page showing through. */
    readonly background?: FControlBackground;
    /** Whether the box's border is drawn at all; defaults to visible. */
    readonly border?: FControlBorderVisibility;
    /** Which edges of the border are drawn; defaults to the whole border. */
    readonly borderEdges?: FControlBorderEdges;
    /** The size of the value's font, largest (1) to smallest (6); defaults to the input's own size. */
    readonly fontSize?: FInputFontSize;
    /** Exact height in pixels. */
    readonly height?: number;
    /** The margin around the input inside the box. A bare size applies to all four sides. */
    readonly inputMargin?: FMarginSize | IFMargin;
    /** The padding inside the input. A bare size applies to all four sides. */
    readonly inputPadding?: FPaddingSize | IFPadding;
    /** The label printed above the box; defaults to the field's own label. */
    readonly label?: string;
    /** The size of the label's font, largest (1) to smallest (6); defaults to 6. */
    readonly labelFontSize?: FControlLabelFontSize;
    /** How heavy the label is drawn; defaults to normal. */
    readonly labelFontWeight?: FControlLabelFontWeight;
    /** The layout its label shows in, for a box whose paper form labels it some other way, such as a cell beside it; defaults to both. */
    readonly labelLayout?: FormLayout;
    /** The colour of the label, from the form's palette; defaults to the page's text colour. A box on a black band takes white. */
    readonly labelTextColor?: FControlLabelTextColor;
    /** The margin around the box, outside its border. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** The shape the box fills as it is typed: its punctuation written in, what does not fit refused. */
    readonly mask?: IInputMask;
    /** The maximum number of characters the box accepts; the mask's length when there is one. */
    readonly maxlength?: number;
    /** Faded text in the empty box, saying what goes in it; hidden while the box is closed. */
    readonly placeholder?: string;
    /** Whether the label is shown; defaults to true. False for a row inside a table that prints its column labels once, in a header row above it. */
    readonly showLabel?: boolean;
    /** Where the value sits across the box; defaults to start. */
    readonly textAlignment?: FInputTextAlignment;
    /** The input type; defaults to text. */
    readonly type?: FInputType;
    /** Exact width in pixels. */
    readonly width?: number;

    onChange: (value: TValueType) => void;
}

/** A write-in text box bound directly to a field model -- its label, enabled state, error state and value are all read straight off it. */
export default function FTextField({ 
    field, 
    background, 
    border, 
    borderEdges, 
    fontSize, 
    height, 
    inputMargin, 
    inputPadding, 
    label, 
    labelFontSize, 
    labelFontWeight, 
    labelLayout, 
    labelTextColor, 
    margin, 
    mask, 
    maxlength, 
    placeholder, 
    showLabel = true, 
    textAlignment, 
    type, 
    width, 
    onChange 
}: IFTextFieldProps): React.JSX.Element {
    const formatter = useMemo(() => mask && createMaskFormatter(mask), [mask]);
    // blacked out: a bar in place of the value, and no issue or hints about it
    const isRedacted = field.getIsRedacted();

    return (
        <FFieldControl background={background} border={border} width={width} height={height} margin={margin} hints={!field.getIsEnabled() || isRedacted ? undefined : field.getHints()} issue={isRedacted ? undefined : field.getIssue()} label={showLabel ? (label ?? field.label) : undefined} labelFor={field.id} labelFontSize={labelFontSize} labelFontWeight={labelFontWeight} labelLayout={labelLayout} labelTextColor={labelTextColor} borderEdges={borderEdges}>
            {isRedacted ? <FRedaction margin={inputMargin} padding={inputPadding} /> : (
                <FFieldInput
                    id={field.id}
                    type={type}
                    disabled={!field.getIsEnabled()}
                    fontSize={fontSize}
                    issueSeverity={field.getIssueSeverity()}
                    margin={inputMargin}
                    formatter={formatter}
                    inputMode={mask?.inputMode}
                    maxlength={maxlength ?? mask?.pattern.length}
                    padding={inputPadding}
                    placeholder={placeholder}
                    symbols={mask && getMaskSymbols(mask)}
                    textAlignment={textAlignment}
                    // the field keeps its case; the box follows as it is typed, so the cursor stays where it was
                    textCase={field instanceof StringFieldModel ? field.textCase : "none"}
                    value={field.getValue()}
                    onChange={onChange}
                />
            )}
        </FFieldControl>
    );
}
