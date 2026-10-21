import React from "react";

import { buildClasses } from "../../utils/class-names";

export type FTimelineEntryVariant = "primary" | "secondary" | "success" | "info" | "warning" | "danger";

interface IFTimelineEntryProps {
    /** When it happened, in milliseconds since the epoch; shown as the time of day. */
    readonly at: number;
    /** Who did it, under the title. */
    readonly byline?: string;
    /** What happened. */
    readonly title: string;
    /** The colour of its dot; defaults to primary. */
    readonly variant?: FTimelineEntryVariant;
}

/** One entry on a timeline: what happened and when, who did it, and -- as its children -- anything more. */
export default function FTimelineEntry({ at, byline, title, variant = "primary", children }: React.PropsWithChildren<IFTimelineEntryProps>): React.JSX.Element {
    const when = new Date(at);

    return (
        <div className={buildClasses("f-timeline__entry", `f-timeline__entry--${variant}`)}>
            <div className="f-timeline__header">
                <span className="f-timeline__title">{title}</span>
                <time className="f-timeline__time" dateTime={when.toISOString()}>{when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
            </div>
            {byline && <div className="f-timeline__byline">{byline}</div>}
            {children && <div className="f-timeline__body">{children}</div>}
        </div>
    );
}
