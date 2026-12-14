import React from "react";

import { FormLayout } from "../../controllers/layout-controller";
import { IFieldIssue } from "../../models/field";
import { buildClasses } from "../../utils/class-names";
import { getMarginStyle, getPaddingStyle, IFMargin, IFPadding, FMarginSize, FPaddingSize } from "../../utils/spacing";
import { RuleIssueSeverity } from "../../validation/rule-issue";

import { FShowIn } from "../show-in";
import { FTooltip } from "../tooltip";

// the form's palette; the names are the theme's $backgrounds
export type FControlBackground = "black" | "white" | "gray" | "primary" | "secondary" | "success" | "info" | "warning" | "danger";
export type FControlBorderEdge = "all" | "top" | "right" | "bottom" | "left";
export type FControlBorderEdges = FControlBorderEdge | FControlBorderEdge[];
export type FControlBorderStyle = "form" | "wizard";
export type FControlBorderVisibility = "visible" | "hidden";
/** The label's font sizes, largest (1) to smallest (6). */
export type FControlLabelFontSize = "1" | "2" | "3" | "4" | "5" | "6";
export type FControlLabelFontWeight = "normal" | "bold";
export type FControlLabelTextCase = "uppercase" | "capitalize" | "none";
// the form's palette; the names are the theme's $texts
export type FControlLabelTextColor = "black" | "white" | "gray" | "primary" | "secondary" | "success" | "info" | "warning" | "danger";
export type FControlRedactionMark = "bar" | "outline";

interface IFFieldControlProps {
    /** Fills the box from the form's palette, as a box on a black band is filled white; defaults to none, the page showing through. */
    readonly background?: FControlBackground;
    /** Whether the border is drawn around the control. */
    readonly border?: FControlBorderVisibility;
    /** Which edges of the border are drawn when the border is visible. */
    readonly borderEdges?: FControlBorderEdges;
    /** Visual style of the border. */
    readonly borderStyle?: FControlBorderStyle;
    /** Helper text rendered below the control. */
    readonly description?: string;
    /** Exact height in pixels. The control content is stretched to fill this height rather than overflowing it. */
    readonly height?: number;
    /** What the box asks for: under it in the wizard, below any issue, and in a tooltip on paper. */
    readonly hints?: ReadonlyArray<string>;
    /** What the last check found on the box: under it in the wizard, and at the top of its tooltip on paper. */
    readonly issue?: IFieldIssue;
    /** Label text displayed above the control. */
    readonly label?: string;
    /** ID of the input the label is associated with, used as the label's htmlFor. */
    readonly labelFor?: string;
    /** The size of the label's font, largest (1) to smallest (6); defaults to 6. */
    readonly labelFontSize?: FControlLabelFontSize;
    /** Font weight of the label text; defaults to normal. */
    readonly labelFontWeight?: FControlLabelFontWeight;
    /** The layout its label shows in, for a box whose paper form labels it some other way, such as a cell beside it; defaults to both. */
    readonly labelLayout?: FormLayout;
    /** The margin applied to the label; defaults to a 4px start offset and no bottom margin. A bare size applies to all four sides. The label is absolutely positioned, so its margins read as offsets from the control rather than as flow spacing. */
    readonly labelMargin?: FMarginSize | IFMargin;
    /** The padding applied to the label. A bare size applies to all four sides. */
    readonly labelPadding?: FPaddingSize | IFPadding;
    /** Text case transform applied to the label. */
    readonly labelTextCase?: FControlLabelTextCase;
    /** The colour of the label, from the form's palette; defaults to the page's text colour. A box on a black band takes white. */
    readonly labelTextColor?: FControlLabelTextColor;
    /** The margin applied to the control. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** The padding applied to the control. A bare size applies to all four sides. */
    readonly padding?: FPaddingSize | IFPadding;
    /** Whether what the box holds is blacked out: a bar is drawn in its place, and its issue and hints are left out; defaults to false. */
    readonly redacted?: boolean;
    /** The margin around the bar drawn while blacked out, as the control it stands in for has. A bare size applies to all four sides. */
    readonly redactionMargin?: FMarginSize | IFMargin;
    /** How the box is marked while blacked out: a solid bar, or an outline saying "Redacted", far lighter on ink for a large box; defaults to bar. */
    readonly redactionMark?: FControlRedactionMark;
    /** The padding around the bar drawn while blacked out; defaults to a text box's, `{ start: 8, top: 16, end: 8, bottom: 4 }`, clear of the label. A bare size applies to all four sides. */
    readonly redactionPadding?: FPaddingSize | IFPadding;
    /** Whether a required indicator is shown next to the label. */
    readonly required?: boolean;
    /** Exact width in pixels. */
    readonly width?: number;
}

function getBorderEdges(edges: FControlBorderEdges): Record<FControlBorderEdge, boolean> {
    const allEdges: FControlBorderEdge[] = ["top", "right", "bottom", "left"];
    const map = {} as Record<FControlBorderEdge, boolean>;

    allEdges.forEach(edge => {
        map[edge] = edges === "all" || (Array.isArray(edges) && edges.includes(edge));
    });

    return map;
}

/** A field control wraps input and provides support for labels and validation feedback. */
export default function FFieldControl({
    background,
    border = "visible",
    borderEdges = "all",
    description,
    height,
    hints: givenHints,
    issue: givenIssue,
    label,
    labelFor,
    labelFontSize,
    labelFontWeight = "normal",
    labelLayout,
    labelMargin,
    labelPadding,
    labelTextCase = "uppercase",
    labelTextColor,
    margin,
    padding,
    redacted = false,
    redactionMargin,
    redactionMark = "bar",
    redactionPadding,
    required = false,
    width,
    children
}: React.PropsWithChildren<IFFieldControlProps>): React.JSX.Element {
    // blacked out: nothing is said about what the box holds
    const hints = redacted ? undefined : givenHints;
    const issue = redacted ? undefined : givenIssue;

    const edges = getBorderEdges(borderEdges);
    const style: React.CSSProperties = {
        ...getMarginStyle(undefined, margin),
        ...getPaddingStyle(undefined, padding)
    };

    if (width !== undefined) {
        style.width = width;
        style.flexShrink = 0;
    }

    if (height !== undefined) {
        style.height = height;
        style.flexShrink = 0;
    }

    const labelStyle: React.CSSProperties = {
        ...getMarginStyle({ start: 4, bottom: 0 }, labelMargin),
        ...getPaddingStyle(undefined, labelPadding)
    };

    // where the value would sit: a text box's padding unless the field gives its control another
    const redactionStyle: React.CSSProperties = {
        ...getMarginStyle(undefined, redactionMargin),
        ...getPaddingStyle({ start: 8, top: 16, end: 8, bottom: 4 }, redactionPadding)
    };

    // paper has no room under a box, so it says the same as the wizard does, in a tooltip
    const tooltipContent = (issue || !!hints?.length) && (
        <>
            {issue && (
                <div className={buildClasses("f-field-tooltip__message", `f-field-tooltip__message--${issue.severity === RuleIssueSeverity.error ? "error" : "warning"}`)}>
                    {issue.message}
                </div>
            )}
            {!!hints?.length && (
                <ul className="f-field-tooltip__hints">
                    {hints.map(hint => <li key={hint}>{hint}</li>)}
                </ul>
            )}
        </>
    );

    const labelElement = label && (
        <label htmlFor={labelFor} style={labelStyle} className={buildClasses(
            "f-field-control__label", "form-label", "position-absolute",
            labelFontSize ? `f-field-control__label--size-${labelFontSize}` : "",
            labelFontWeight === "bold" ? "fw-bold" : "",
            labelTextCase === "uppercase" ? "text-uppercase" : "",
            labelTextCase === "capitalize" ? "text-capitalize" : "",
            labelTextColor ? `f-field-control__label--${labelTextColor}` : ""
        )}>
            {label} {required && <span className="text-danger">*</span>}
        </label>
    );

    return (
        <div data-field-id={labelFor} style={style} className={buildClasses(
            "f-field-control position-relative",
            background ? `f-field-control--${background}` : "",
            border === "hidden" ? "border-0" : "",
            border === "visible" && edges.top ? "border-top" : "",
            border === "visible" && edges.right ? "border-end" : "",
            border === "visible" && edges.bottom ? "border-bottom" : "",
            border === "visible" && edges.left ? "border-start" : ""
        )}>
            {/* a label for one layout only, as a form shows anything for one layout */}
            {labelLayout ? <FShowIn layout={labelLayout}>{labelElement}</FShowIn> : labelElement}
            <FTooltip className="f-field-control__content" content={tooltipContent} delay={400} suppressWithin=".f-wizard" tooltipClassName="f-field-tooltip">
                {/* blacked out: a bar in place of the control, which starts afresh once the bar is lifted */}
                {redacted
                    ? (
                        <div className={buildClasses("f-field-control__redaction", redactionMark === "outline" ? "f-field-control__redaction--outline" : "")} role="img" aria-label="Redacted" style={redactionStyle}>
                            {redactionMark === "outline" && <span className="f-field-control__redaction-label">Redacted</span>}
                        </div>
                    )
                    : children}
            </FTooltip>
            {issue && (
                <div className={buildClasses("f-field-control__message", `f-field-control__message--${issue.severity === RuleIssueSeverity.error ? "error" : "warning"}`)}>
                    {issue.message}
                </div>
            )}
            {!!hints?.length && (
                <ul className="f-field-control__hints">
                    {hints.map(hint => <li key={hint} className="f-field-control__hint">{hint}</li>)}
                </ul>
            )}
            {description && (
                <small className="form-text text-muted d-inline-block">{description}</small>
            )}
        </div>
    );
}
