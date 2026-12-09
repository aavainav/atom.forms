import React from "react";

import { buildClasses } from "../../utils/class-names";

import { FIcon } from "../icon";

interface IFCommentMarkerProps {
    /** How many comments the marker stands for. With none it is an invitation to add the first, shown when its control is hovered or it is focused. */
    readonly count: number;
    /** Whether any of them has not been resolved, which is what the marker draws attention to. */
    readonly hasOpen?: boolean;
    /** Whether the box is locked, so a marker with no comments shows a lock on hover rather than an invitation, and is no button. */
    readonly isLocked?: boolean;
    /** What the marker does, or for a lock why there is nothing to do, for assistive technology and the tooltip. */
    readonly label: string;

    /** Invoked when the marker is clicked; a lock is never clicked. */
    onClick: () => void;
}

/** A button in the corner of a control: the number of comments on it, an invitation to add the first, or -- for a locked box -- a lock. The control it sits in has to be positioned. */
export default function FCommentMarker({ count, hasOpen = false, isLocked = false, label, onClick }: IFCommentMarkerProps): React.JSX.Element {
    // a lock has nothing behind it, so it is no button; it shows on hover as the invitation does
    if (isLocked && count === 0) {
        return (
            <span className="f-comment-marker f-comment-marker--empty f-comment-marker--locked" role="img" aria-label={label} title={label}>
                <FIcon icon="lock" variant="none" />
            </span>
        );
    }

    return (
        <button
            type="button"
            className={buildClasses("f-comment-marker", count ? "f-comment-marker--commented" : "f-comment-marker--empty", hasOpen ? "f-comment-marker--open" : "")}
            aria-label={label}
            title={label}
            onClick={onClick}
        >
            {count > 0 ? count : <FIcon icon="chat-left-text" variant="light" />}
        </button>
    );
}
