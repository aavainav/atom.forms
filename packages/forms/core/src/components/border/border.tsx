import React from "react";

import { buildClasses } from "../../utils/class-names";
import { getPaddingStyle, IFPadding, FPaddingSize } from "../../utils/spacing";

/** A fill from the form's own palette; each colour has a day and a night value, so none glares in the dark. The values are the `$backgrounds` map in theme/_theme.scss. */
export type FBorderBackground = "black" | "white" | "gray" | "primary" | "secondary" | "success" | "info" | "warning" | "danger";
export type FBorderContentAlignment = "start" | "center" | "end" | "baseline" | "stretch";
export type FBorderContentJustify = "start" | "center" | "end" | "between" | "around" | "evenly";
export type FBorderEdge = "all" | "top" | "right" | "bottom" | "left";
export type FBorderEdges = FBorderEdge | FBorderEdge[];
export type FBorderTextAlignment = "start" | "center" | "end";
export type FBorderVisibility = "visible" | "hidden";

interface IFBorderProps {
    /** Fills the box, as a form's black bands are filled; the text drawn in it sets its own colour (FLabel's textColor). At night a black or white fill gives way to the page, and a colour keeps a faint tint. */
    readonly background?: FBorderBackground;
    /** Determines whether or not to show the border; defaults to `visible`. */
    readonly border?: FBorderVisibility;
    /** The edges to apply the border to; defaults to "all". Pass an array (e.g. `["top", "bottom"]`) or "all". */
    readonly borderEdges?: FBorderEdges;
    /** Vertical alignment of content using Bootstrap align-items utilities. */
    readonly contentAlignment?: FBorderContentAlignment;
    /** Horizontal alignment of content using Bootstrap justify-content utilities. */
    readonly contentJustify?: FBorderContentJustify;
    /** Exact height in pixels. The content is stretched to fill this height rather than overflowing it. */
    readonly height?: number;
    /** The space between the border and its content, in pixels. A bare size applies to all four sides. */
    readonly padding?: FPaddingSize | IFPadding;
    /** Aligns the text inside the box, as a heading or a notice centred under a border is. */
    readonly textAlignment?: FBorderTextAlignment;
    /** Exact width in pixels. */
    readonly width?: number;
}

function getBorderEdges(edges: FBorderEdges): Record<FBorderEdge, boolean> {
    const allEdges: FBorderEdge[] = ["top", "right", "bottom", "left"];
    const map = {} as Record<FBorderEdge, boolean>;

    allEdges.forEach(edge => {
        map[edge] = edges === "all" || (Array.isArray(edges) && edges.includes(edge));
    });

    return map;
}

/** Defines the forms border component. */
export default function FBorder({ 
    background,
    border = "visible", 
    borderEdges = "all", 
    contentAlignment, 
    contentJustify, 
    height, 
    padding,
    textAlignment,
    width, 
    children 
}: React.PropsWithChildren<IFBorderProps>): React.JSX.Element {
    const edges = getBorderEdges(borderEdges);
    const style: React.CSSProperties = { ...getPaddingStyle(undefined, padding) };

    if (width !== undefined) {
        style.width = width;
        style.flexShrink = 0;
    }

    if (height !== undefined) {
        style.height = height;
        style.flexShrink = 0;
    }

    const alignClass = contentAlignment ? `align-items-${contentAlignment}` : "";
    const justifyClass = contentJustify ? `justify-content-${contentJustify}` : "";
    const flexClass = (contentJustify || contentAlignment) ? "d-flex" : "";

    return (
        <div style={style} className={buildClasses(
            "f-border",
            background ? `f-border--filled f-border--${background}` : "",
            border === "hidden" ? "border-0" : "",
            border === "visible" && edges.top ? "border-top" : "",
            border === "visible" && edges.right ? "border-end" : "",
            border === "visible" && edges.bottom ? "border-bottom" : "",
            border === "visible" && edges.left ? "border-start" : "",
            textAlignment ? `text-${textAlignment}` : ""
        )}>
            <div className={buildClasses("f-border__content", flexClass, justifyClass, alignClass)}>
                {children}
            </div>
        </div>
    );
}
