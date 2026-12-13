import React from "react";
import { useControllerManager, IModalOptions, FButton, FLabel, FOffCanvas } from "@forms/core";

import { IReviewController } from "../controllers";
import { useCanComment, useReviewComments } from "../hooks";
import { IReviewComment, ReviewTarget } from "../models";
import { ReviewEntry } from "./review-entry";
import { getThreadModal } from "./thread-modal";

interface IReviewContentsProps {
    /** Shown at the top of the panel, for the host to say something about the comments, such as how the assistant's reading stands. */
    readonly notice?: React.ReactNode;

    /** Closes the panel the contents are in: the header's close button, and after going to what a comment is about. */
    readonly onClose: () => void;
    /** Opens a modal at the root of whatever is hosting the report, for commenting on the report as a whole. */
    readonly showModal: (options: IModalOptions) => void;
}

/** The report as a whole, which has no control to carry a marker, so it is commented on from here. */
const report: ReviewTarget = { level: "form" };

/** Open ones first; a stable sort, so each group stays in the order its comments were made. */
const byOpen = (a: IReviewComment, b: IReviewComment): number => Number(a.isResolved) - Number(b.isResolved);

/** What the review panel shows: every comment, open ones first, the assistant's suggestions for a reviewer, and a way to comment on the report. */
export const ReviewContents = ({ notice, onClose, showModal }: IReviewContentsProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const review = controllers.getController<IReviewController>(IReviewController);
    const comments = useReviewComments(review);
    const canComment = useCanComment();

    const ordered = comments.filter(comment => comment.source === "reviewer").sort(byOpen);
    const suggestions = review.canSeeSuggestions ? comments.filter(comment => comment.source === "assistant").sort(byOpen) : [];

    return (
        <>
            <FOffCanvas.Header borderVisibility="visible" onClose={onClose}><h5>Review</h5></FOffCanvas.Header>
            <FOffCanvas.Body>
                {notice}
                {canComment && (
                    <FButton
                        variant="outline-primary"
                        text="Comment on the report"
                        onClick={() => showModal(getThreadModal(report, review.describeTarget(report)))}
                    />
                )}
                {ordered.length === 0
                    ? <FLabel margin={{ top: 16 }}>No comments yet.</FLabel>
                    : (
                        <div className="f-comment-list">
                            {ordered.map(comment => (
                                <ReviewEntry key={comment.id} comment={comment} onNavigate={onClose} />
                            ))}
                        </div>
                    )}
                {suggestions.length > 0 && (
                    <>
                        <FLabel fontWeight="bold" margin={{ top: 16, bottom: 8 }}>Suggestions ({suggestions.length})</FLabel>
                        <div className="f-comment-list">
                            {suggestions.map(comment => (
                                <ReviewEntry key={comment.id} comment={comment} onNavigate={onClose} />
                            ))}
                        </div>
                    </>
                )}
            </FOffCanvas.Body>
        </>
    );
};
