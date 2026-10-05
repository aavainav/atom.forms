import { useCallback, useSyncExternalStore } from "react";

import { INavigationController, INavigationTarget } from "../controllers/navigation-controller";

/** Subscribes to the navigation controller, re-rendering whenever a navigation is requested or cleared. */
export function useNavigationTarget(controller: INavigationController): INavigationTarget | undefined {
    // stable subscribe, keyed on the cached controller; the event hands back a listener, not an unsubscribe
    const subscribe = useCallback((onStoreChange: () => void) => {
        const listener = controller.onChanged(onStoreChange);
        return () => listener.remove();
    }, [controller]);

    // the snapshot is the stored state itself, never a fresh object
    return useSyncExternalStore(subscribe, () => controller.target, () => controller.target);
}
