import { IControllerManager, IModalOptions } from "@forms/core";

import { IReviewController } from "../controllers";
import { ReviewTarget } from "../models";
import { ReviewThread } from "./review-thread";

/** Gets the options for a modal showing a target's comments, for the host to open wherever it opens modals; `canAdd` is false for a locked box. */
export function getThreadModal(controllers: IControllerManager, target: ReviewTarget, canAdd = true): IModalOptions {
    return {
        title: controllers.getController<IReviewController>(IReviewController).describeTarget(target),
        content: ReviewThread,
        contentProps: { canAdd, controllers, target },
        close: { invoke: async () => ({ result: true }) },
        actions: [{ title: "Close", invoke: async () => ({ result: true }) }]
    };
}
