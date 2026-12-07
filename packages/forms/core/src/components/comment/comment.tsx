import React from "react";

import { buildClasses } from "../../utils/class-names";
import { getMarginStyle, IFMargin, FMarginSize } from "../../utils/spacing";
import { FIcon } from "../icon";

interface IFCommentProps {
    /** When the comment was made, in milliseconds since the epoch. */
    readonly at: number;
    /** Who made it. */
    readonly author: string;
    /** A bootstrap icon before the author's name, marking who wrote it, such as the assistant. */
    readonly icon?: string;
    /** Whether it has been dealt with. */
    readonly isResolved?: boolean;
    /** Sets the margin of the comment; defaults to 16 below, so a list of them is spaced. A bare size applies to all four sides. */
    readonly margin?: FMarginSize | IFMargin;
    /** What a resolved comment is marked; defaults to "Resolved". */
    readonly resolvedLabel?: string;
    /** What it says. */
    readonly text: string;
}

/** A comment on a report: who made it and when, what it says, and -- as its children -- whatever can be done with it. */
export default function FComment({ at, author, icon, isResolved = false, margin, resolvedLabel = "Resolved", text, children }: React.PropsWithChildren<IFCommentProps>): React.JSX.Element {
    const madeAt = new Date(at);

    return (
        <div style={getMarginStyle({ bottom: 16 }, margin)} className={buildClasses("f-comment", isResolved ? "f-comment--resolved" : "")}>
            <div className="f-comment__header">
                <span className="f-comment__author">{icon && <FIcon icon={icon} variant="primary" />}{author}</span>
                <time className="f-comment__time" dateTime={madeAt.toISOString()}>{madeAt.toLocaleString()}</time>
                {isResolved && <span className="f-comment__status">{resolvedLabel}</span>}
            </div>
            <div className="f-comment__text">{text}</div>
            {children && <div className="f-comment__actions">{children}</div>}
        </div>
    );
}
