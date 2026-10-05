import { useCallback, useSyncExternalStore } from "react";

import { IReviewController } from "../controllers";
import { IReviewComment } from "../models";

/** Subscribes to the review controller, re-rendering with the comments whenever one is added or changed. */
export function useReviewComments(controller: IReviewController): ReadonlyArray<IReviewComment> {
    // stable subscribe, keyed on the cached controller; the event hands back a listener, not an unsubscribe
    const subscribe = useCallback((onStoreChange: () => void) => {
        const listener = controller.onChanged(onStoreChange);
        return () => listener.remove();
    }, [controller]);

    // the controller holds the same array until a comment changes, which is what makes it a snapshot
    return useSyncExternalStore(subscribe, () => controller.comments, () => controller.comments);
}
