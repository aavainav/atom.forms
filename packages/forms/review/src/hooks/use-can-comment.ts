import { useEventValue, IControllerManager } from "@forms/core";

import { getReviewController } from "../controllers";

/** Subscribes to the form, re-rendering when whether a comment can be added changes, as a reviewer's approving or rejecting the report does by moving it out of review. */
export function useCanComment(controllers: IControllerManager) {
    const review = getReviewController(controllers);

    // every edit fires, but only a different answer re-renders
    return useEventValue<boolean>(controllers.getFormController().onChanged, () => review.canComment);
}
