import React from "react";
import { useControllerManager, IPanelController, FBadge, FButton, FIcon, FTooltip, TooltipPlacement } from "@forms/core";

import { IReviewController } from "../controllers";
import { useReviewComments } from "../hooks";

/** The option's props, declared here so this package doesn't depend on whoever renders it. */
export interface IReviewOptionProps {
    /** The name the option is offered under, shown as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as whoever renders it lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
}

/** Defines the option for opening the review panel, which lists the comments made on the current report. */
export const ReviewOption = ({ title, tooltipPlacement }: IReviewOptionProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const panel = controllers.getController<IPanelController>(IPanelController);
    const review = controllers.getController<IReviewController>(IReviewController);

    // the badge carries how many comments are still open, so it redraws as they are added and resolved
    useReviewComments(review);

    // a reviewer is shown the assistant's suggestions as well, which hold nothing up and so aren't in openCount
    const open = controllers.role === "reviewer" ? review.openCount + review.openSuggestionCount : review.openCount;

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="review-button" variant="light" type="button" onClick={() => panel.toggle("review")}>
                <FIcon icon="chat-left-text" />
                {open > 0 && <FBadge variant="danger" pill overlay label="open">{open}</FBadge>}
            </FButton>
        </FTooltip>
    );
};
