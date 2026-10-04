import React from "react";
import { IControllerManager, IModalOptions, FButton, FLabel, FOffCanvas } from "@forms/core";

import { getReviewController } from "../controllers";
import { useCanComment, useReviewComments } from "../hooks";
import { ReviewEntry } from "./review-entry";
import { getThreadModal } from "./thread-modal";

interface IReviewContentsProps {
    /** The controllers belonging to the form being reviewed. */
    readonly controllers: IControllerManager;
    /** Opens a modal at the root of whatever is hosting the report, for commenting on the report as a whole. */
    readonly showModal: (options: IModalOptions) => void;
    /** Closes the panel the contents are in: the header's close button, and after going to what a comment is about. */
    readonly onClose: () => void;
}

/**
 * What the review panel shows: every comment on the report, open ones first, and a way to comment on the report as a
 * whole. Whoever mounts it supplies the off-canvas around it.
 */
export const ReviewContents = ({ controllers, showModal, onClose }: IReviewContentsProps): React.JSX.Element => {
    const review = getReviewController(controllers);
    const comments = useReviewComments(review);
    const canComment = useCanComment(controllers);

    // a stable sort, so each group stays in the order its comments were made
    const ordered = [...comments].sort((a, b) => Number(a.isResolved) - Number(b.isResolved));

    return (
        <>
            <FOffCanvas.Header borderVisibility="visible" onClose={onClose}><h5>Review</h5></FOffCanvas.Header>
            <FOffCanvas.Body>
                {canComment && (
                    <FButton
                        variant="outline-primary"
                        text="Comment on the report"
                        onClick={() => showModal(getThreadModal(controllers, { level: "form" }))}
                    />
                )}
                {ordered.length === 0
                    ? <FLabel margin={{ top: 16 }}>No comments yet.</FLabel>
                    : (
                        <div className="f-comment-list">
                            {ordered.map(comment => (
                                <ReviewEntry key={comment.id} comment={comment} controllers={controllers} onNavigate={onClose} />
                            ))}
                        </div>
                    )}
            </FOffCanvas.Body>
        </>
    );
}
