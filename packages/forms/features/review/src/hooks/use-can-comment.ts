import { useControllerManager, useEventValue } from "@forms/core";

import { IReviewController } from "../controllers";

/** Subscribes to the form, re-rendering when whether a comment can be added changes, as a reviewer's approving or rejecting the report does by moving it out of review. */
export function useCanComment() {
    const controllers = useControllerManager();
    const review = controllers.getController<IReviewController>(IReviewController);

    // every edit fires, but only a different answer re-renders
    return useEventValue<boolean>(controllers.getFormController().onChanged, () => review.canComment);
}
