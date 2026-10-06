import { useEventValue } from "@forms/core";

import { IReviewController } from "../controllers";
import { IReviewComment } from "../models";

/** Subscribes to the review controller, re-rendering with the comments whenever one is added or changed. */
export function useReviewComments(controller: IReviewController) {
    // the same array until a comment changes
    return useEventValue<ReadonlyArray<IReviewComment>>(controller.onChanged, () => controller.comments);
}
