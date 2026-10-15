import React from "react";
import { buildClasses } from "../../utils/class-names";
import { getMarginStyle, getPaddingStyle, FMarginSize, FPaddingSize, IFMargin, IFPadding } from "../../utils/spacing";

export type FLabelSize = "1" | "2" | "3" | "4" | "5" | "6";
export type FLabelTextAlignment = "start" | "center" | "end";
/** A text colour Bootstrap has a `text-*` class for. */
export type FLabelTextColor = "primary" | "secondary" | "success" | "info" | "warning" | "danger" | "light" | "dark" | "body" | "black" | "white";

interface IFLabelProps {
    /** Sets the size of the label font; default to `6`. Label sizes go in asc order from largest `(1)` to smallest `(6)`. */
    readonly fontSize?: FLabelSize;
    /** Sets the margin of the label. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** Sets the padding of the label. A bare size applies to all four sides. */
    readonly padding?: FPaddingSize | IFPadding;
    /** Sets the alignment of the text; default to start. */
    readonly textAlignment?: FLabelTextAlignment;
    /** Sets the colour of the text; defaults to secondary. White goes on a filled border, as a form's black bands have. */
    readonly textColor?: FLabelTextColor;
}

/** Defines a form label, which is a stand alone label. */
export default function FLabel({ fontSize = "6", margin, padding, textAlignment = "start", textColor = "secondary", children }: React.PropsWithChildren<IFLabelProps>): React.JSX.Element {
    const style: React.CSSProperties = {
        ...getMarginStyle(undefined, margin),
        ...getPaddingStyle(undefined, padding)
    };

    return (
        <span style={style} className={buildClasses(
            "f-label",
            "d-block",
            `fs-${fontSize}`,
            `text-${textAlignment}`,
            `text-${textColor}`
        )}>{children}</span>
    );
}