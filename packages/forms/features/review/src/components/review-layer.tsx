import React from "react";
import { createPortal } from "react-dom";
import { getFieldControl, useActivePageId, useControllerManager, usePrintState, IModalOptions, INavigationController, IPrintController, FCommentMarker } from "@forms/core";

import { IReviewController } from "../controllers";
import { useCanComment, useReviewComments } from "../hooks";
import { getThreadModal } from "./thread-modal";

/** What the review layer takes. */
interface IReviewLayerProps {
    /** Opens a modal at the root of whatever is hosting the report -- never inside the report, which is scrolled and clipped. */
    readonly showModal: (options: IModalOptions) => void;
}

/** What a field's marker takes: the layer's props, and the field it marks. */
interface IFieldMarkerProps extends IReviewLayerProps {
    /** The field's id, which is also the DOM id of its input. */
    readonly fieldId: string;
}

/** Puts a marker in the corner of one field's control: how many comments it has, or -- for a reviewer -- an invitation to add one, or a lock where none can be. */
const FieldMarker = ({ fieldId, showModal }: IFieldMarkerProps): React.JSX.Element | null => {
    const controllers = useControllerManager();

    const review = controllers.getController<IReviewController>(IReviewController);
    const control = getFieldControl(fieldId);
    const target = review.locateField(fieldId);

    if (!control || !target) {
        return null;
    }

    const comments = review.getComments(target);
    const canAdd = review.canCommentOnField(fieldId);
    // a reviewer who could comment, on a box nobody can change
    const isLocked = review.canComment && !canAdd;

    // nothing to show, and nothing to add: an officer reading a report with no comment on this field has no use for a marker
    if (comments.length === 0 && !review.canComment) {
        return null;
    }

    const hasOpen = comments.some(comment => !comment.isResolved);
    const label = comments.length === 0
        ? (isLocked ? "Locked: this box can't be changed" : "Add a comment")
        : `${comments.length === 1 ? "1 comment" : `${comments.length} comments`}${hasOpen ? "" : ", all resolved"}`;

    // portaled into the control, so the marker is placed by the control's own box and follows it as the page scrolls
    return createPortal(
        <FCommentMarker count={comments.length} hasOpen={hasOpen} isLocked={isLocked} label={label} onClick={() => showModal(getThreadModal(target, review.describeTarget(target), canAdd))} />,
        control
    );
};

/** The comment markers over a form, one portaled into each field's control on the page showing; none while printing. */
export const ReviewLayer = ({ showModal }: IReviewLayerProps): React.JSX.Element | null => {
    const controllers = useControllerManager();

    const review = controllers.getController<IReviewController>(IReviewController);
    const locator = controllers.getFormController().locator;
    const activePageId = useActivePageId(controllers.getController<INavigationController>(INavigationController));
    const printState = usePrintState(controllers.getController<IPrintController>(IPrintController));

    // redraws as the comments change and as whether one can be added changes
    useReviewComments(review);
    useCanComment();

    // a page not showing has no controls in the document, so only the active page's fields can be marked
    if (printState || !activePageId) {
        return null;
    }

    return (
        <>
            {locator.getFieldIds(activePageId).map(fieldId => (
                <FieldMarker key={fieldId} fieldId={fieldId} showModal={showModal} />
            ))}
        </>
    );
};
