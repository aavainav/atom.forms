import { useRef } from "react";

import { IControllerChangedEventArgs, IControllerManager } from "../controllers/controller-manager";
import { useControllerManager } from "./use-controller-manager";
import { useEventValue } from "./use-event-value";

/** An answer the hook has handed back, boxed so an answer of `undefined` still counts as one. */
interface ISelectedValue<T> {
    readonly value: T;
}

/** Re-renders with what `select` answers whenever any of the report's controllers changes; `isEqual` keeps an equal answer from re-rendering. */
export function useControllers<T>(select: (controllers: IControllerManager) => T, isEqual: (previous: T, next: T) => boolean = Object.is): T {
    const controllers = useControllerManager();

    // the last answer, handed back while an equal one is selected, so the snapshot stays the same object
    const last = useRef<ISelectedValue<T>>(undefined);

    return useEventValue<T, IControllerChangedEventArgs>(controllers.onControllerChanged, () => {
        const next = select(controllers);

        if (last.current && isEqual(last.current.value, next)) {
            return last.current.value;
        }

        last.current = { value: next };
        return next;
    });
}
