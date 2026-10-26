import { useCallback, useRef } from "react";

import { IController, IControllerToken } from "../controllers/controller";
import { IControllerChangedEventArgs, IControllerManager } from "../controllers/controller-manager";
import { useControllerManager } from "./use-controller-manager";
import { useEventValue } from "./use-event-value";

/** An answer the hook has handed back, boxed so an answer of `undefined` still counts as one. */
interface ISelectedValue<T> {
    readonly value: T;
}

/** Whether a new answer is the same as the last, so the last is kept and nothing re-renders. */
export type IsSameAnswer<T> = (previous: T, next: T) => boolean;

/** Works out an answer from the report's controllers. */
export type SelectFromControllers<T> = (controllers: IControllerManager) => T;

/** Re-renders with what `select` answers whenever one of the controllers named changes, or one they depend on; `isEqual` keeps an equal answer from re-rendering. For a reader whose controllers are declared elsewhere, as the options bar's are; one controller is `useControllerState`. */
export function useControllers<T>(tokens: ReadonlyArray<IControllerToken<IController>>, select: SelectFromControllers<T>, isEqual: IsSameAnswer<T> = Object.is): T {
    const controllers = useControllerManager();

    // the last answer, handed back while an equal one is selected, so the snapshot stays the same object
    const last = useRef<ISelectedValue<T>>(undefined);
    // keyed on the keys rather than the list, so a list built every render subscribes once
    const keys = tokens.map(token => token.key).join(" ");
    const accept = useCallback(({ key }: IControllerChangedEventArgs) => keys.split(" ").includes(key), [keys]);

    return useEventValue<T, IControllerChangedEventArgs>(controllers.onControllerChanged, () => {
        const next = select(controllers);

        if (last.current && isEqual(last.current.value, next)) {
            return last.current.value;
        }

        last.current = { value: next };
        return next;
    }, accept);
}
