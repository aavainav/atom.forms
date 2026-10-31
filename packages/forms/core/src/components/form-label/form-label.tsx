import React from "react";

import { buildClasses } from "../../utils/class-names";
import { getMarginStyle, getPaddingStyle, IFMargin, IFPadding, FMarginSize, FPaddingSize } from "../../utils/spacing";

export type FLabelFontWeight = "bold" | "normal";
export type FLabelSize = "1" | "2" | "3" | "4" | "5" | "6";
export type FLabelTextAlignment = "start" | "center" | "end";
/** A text colour from the form's own palette; each colour has a day and a night value, so all stay readable. The values are the `$texts` map in theme/_theme.scss. */
export type FLabelTextColor = "black" | "white" | "gray" | "primary" | "secondary" | "success" | "info" | "warning" | "danger";

interface IFLabelProps {
    /** Sets the size of the label font; defaults to `6`. Label sizes go in asc order from largest `(1)` to smallest `(6)`. */
    readonly fontSize?: FLabelSize;
    /** Sets the weight of the label font; defaul to normal. */
    readonly fontWeight?: FLabelFontWeight;
    /** Sets the margin of the label. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** Sets the padding of the label. A bare size applies to all four sides. */
    readonly padding?: FPaddingSize | IFPadding;
    /** Sets the alignment of the text; defaults to start. */
    readonly textAlignment?: FLabelTextAlignment;
    /** Sets the colour of the text; defaults to secondary. A title on a black band takes white. */
    readonly textColor?: FLabelTextColor;
}

/** Defines a form label, which is a stand alone label. */
export default function FLabel({ fontSize = "6", fontWeight = "normal", margin, padding, textAlignment = "start", textColor = "secondary", children }: React.PropsWithChildren<IFLabelProps>): React.JSX.Element {
    const style: React.CSSProperties = {
        ...getMarginStyle(undefined, margin),
        ...getPaddingStyle(undefined, padding)
    };

    return (
        <span style={style} className={buildClasses(
            "f-label",
            "d-block",
            `f-label--size-${fontSize}`,
            `text-${textAlignment}`,
            `f-label--${textColor}`,
            `fw-${fontWeight}`
        )}>{children}</span>
    );
}