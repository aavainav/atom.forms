import React from "react";
import { useControllerManager, INavigationController, FButton, FLabel } from "@forms/core";

import { IReviewController } from "../controllers";
import { IReviewComment } from "../models";
import { ResolvableComment } from "./resolvable-comment";

interface IReviewEntryProps {
    /** The comment to display. */
    readonly comment: IReviewComment;
    /** Invoked after the entry navigates the form to what its comment is about. */
    readonly onNavigate: () => void;
}

/** Defines an entry in the review panel: a comment, where in the form it was made -- which takes the user there -- and the means to resolve it. */
export const ReviewEntry = ({ comment, onNavigate }: IReviewEntryProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const review = controllers.getController<IReviewController>(IReviewController);
    const location = review.describeTarget(comment.target);
    const destination = review.getNavigationTarget(comment.target);

    const navigate = (): void => {
        if (destination) {
            controllers.getController<INavigationController>(INavigationController).goTo(destination);
            onNavigate();
        }
    };

    return (
        <>
            {/* the whole form, and a page since removed, have nowhere to go */}
            {destination
                ? <FButton type="button" variant="link" size="small" text={location} onClick={navigate} />
                : <FLabel>{location}</FLabel>}
            <ResolvableComment comment={comment} />
        </>
    );
};
