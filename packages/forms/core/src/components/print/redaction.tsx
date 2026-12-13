import React from "react";

import { getMarginStyle, getPaddingStyle, IFMargin, IFPadding, FMarginSize, FPaddingSize } from "../../utils/spacing";

interface IFRedactionProps {
    /** The margin around the bar inside its box, as the control it stands in for has. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** The padding around the bar inside its box; defaults to a text box's, `{ start: 8, top: 16, end: 8, bottom: 4 }`, clear of the label. A bare size applies to all four sides. */
    readonly padding?: FPaddingSize | IFPadding;
}

/** A solid bar where a blacked-out box's value would be drawn. It is never handed the value, so it cannot show it. */
export default function FRedaction({ margin, padding }: IFRedactionProps): React.JSX.Element {
    const style: React.CSSProperties = {
        ...getMarginStyle(undefined, margin),
        ...getPaddingStyle({ start: 8, top: 16, end: 8, bottom: 4 }, padding)
    };

    return <div className="f-redaction" role="img" aria-label="Redacted" style={style} />;
}
