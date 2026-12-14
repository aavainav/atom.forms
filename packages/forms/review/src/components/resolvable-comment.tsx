import React from "react";
import { useControllerManager, FButton, FComment } from "@forms/core";

import { IReviewController } from "../controllers";
import { isSuggestion, IReviewComment } from "../models";

/** What a resolvable comment takes. */
interface IResolvableCommentProps {
    /** The comment to display. */
    readonly comment: IReviewComment;
}

/** A comment shown with the means to resolve or reopen it, used wherever comments are listed. */
export const ResolvableComment = ({ comment }: IResolvableCommentProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const review = controllers.getController<IReviewController>(IReviewController);
    const suggested = isSuggestion(comment);

    return (
        <FComment at={comment.at} author={comment.author.name} icon={suggested ? "stars" : undefined} isResolved={comment.isResolved} resolvedLabel={suggested ? "Dismissed" : undefined} text={comment.text}>
            {review.canResolve && (
                <FButton
                    variant="outline-secondary"
                    size="small"
                    text={suggested ? (comment.isResolved ? "Restore" : "Dismiss") : (comment.isResolved ? "Reopen" : "Resolve")}
                    onClick={() => review.setResolved(comment.id, !comment.isResolved)}
                />
            )}
        </FComment>
    );
};
