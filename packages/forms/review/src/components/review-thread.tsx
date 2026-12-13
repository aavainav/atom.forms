import React, { useId, useState } from "react";
import { useControllerManager, FButton, FFieldTextArea, FLabel } from "@forms/core";

import { IReviewController } from "../controllers";
import { useCanComment, useReviewComments } from "../hooks";
import { ReviewTarget } from "../models";
import { ResolvableComment } from "./resolvable-comment";

interface IReviewThreadProps {
    /** Whether a comment can be added here, on top of whether one can be at all; false for a locked box. Defaults to true. */
    readonly canAdd?: boolean;
    /** What the comments are about. */
    readonly target: ReviewTarget;
}

/** Defines the body of the thread modal: the comments made on one target, with the means to resolve them and to add another. */
export const ReviewThread = ({ canAdd = true, target }: IReviewThreadProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const review = controllers.getController<IReviewController>(IReviewController);

    const commentId = useId();
    const [text, setText] = useState("");

    // the subscription is what schedules a render when a comment is added or resolved; they are read through the controller
    useReviewComments(review);
    const canComment = useCanComment();

    const comments = review.getComments(target);

    const add = (): void => {
        review.add(target, text);
        setText("");
    };

    return (
        <>
            {comments.length === 0 && <FLabel margin={{ bottom: 16 }}>No comments yet.</FLabel>}
            {comments.length > 0 && (
                <div className="f-comment-list">
                    {comments.map(comment => (
                        <ResolvableComment key={comment.id} comment={comment} />
                    ))}
                </div>
            )}
            {canComment && canAdd && (
                <>
                    <FFieldTextArea id={commentId} label="Add a comment" placeholder="Add a comment" margin={{ bottom: 8 }} value={text} onChange={setText} />
                    <FButton text="Comment" disabled={!text.trim()} onClick={add} />
                </>
            )}
        </>
    );
};
