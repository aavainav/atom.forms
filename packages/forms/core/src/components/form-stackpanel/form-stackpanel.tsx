import React from "react";

import { buildClasses } from "../../utils/class-names";

export type FStackPanelContentAlignment = "start" | "center" | "end" | "baseline" | "stretch";
export type FStackPanelContentJustify = "start" | "center" | "end" | "between" | "around" | "evenly";
export type FStackPanelDirection = "vertical" | "horizontal";

interface IFFormStackPanelProps {
    /** Lines the children up across the panel's direction (Bootstrap's align-items). */
    readonly contentAlignment?: FStackPanelContentAlignment;
    /** Spreads the children along the panel's direction (Bootstrap's justify-content). */
    readonly contentJustify?: FStackPanelContentJustify;
    /** The direction which the content is display, horizontally or vertically; defaults to vertical. */
    readonly direction?: FStackPanelDirection;
    /** Exact height in pixels. The children are stretched to fill this height rather than overflowing it. */
    readonly height?: number;
}

export default function FFormStackPanel({ contentAlignment, contentJustify, direction = "vertical", height, children }: React.PropsWithChildren<IFFormStackPanelProps>): React.JSX.Element {
    const style: React.CSSProperties = {};

    if (height !== undefined) {
        style.height = height;
        style.flexShrink = 0;
    }

    return (
        <div
            style={style}
            className={buildClasses(
                "f-form-stackpanel",
                "d-flex",
                direction === "horizontal" ? "flex-row" : "flex-column",
                contentAlignment ? `align-items-${contentAlignment}` : "",
                contentJustify ? `justify-content-${contentJustify}` : ""
            )}
        >
            {children}
        </div>
    );
}
