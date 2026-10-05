import { useCallback, useSyncExternalStore } from "react";
import { IControllerManager } from "@forms/core";

import { getReviewController } from "../controllers";

/** Subscribes to the form, re-rendering when whether a comment can be added changes, as a reviewer's approving or rejecting the report does by moving it out of review. */
export function useCanComment(controllers: IControllerManager): boolean {
    const review = getReviewController(controllers);
    const formController = controllers.getFormController();

    // stable subscribe, keyed on the cached form controller; only a different answer re-renders
    const subscribe = useCallback((onStoreChange: () => void) => {
        const listener = formController.onChanged(onStoreChange);
        return () => listener.remove();
    }, [formController]);

    return useSyncExternalStore(subscribe, () => review.canComment, () => review.canComment);
}
