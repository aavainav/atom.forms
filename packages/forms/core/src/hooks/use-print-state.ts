import { useCallback, useSyncExternalStore } from "react";

import { IPrintController, IPrintState } from "../controllers/print-controller";

/** Subscribes to the print controller, re-rendering whenever a print begins or ends. */
export function usePrintState(controller: IPrintController): IPrintState | undefined {
    // stable subscribe, keyed on the cached controller; the event hands back a listener, not an unsubscribe
    const subscribe = useCallback((onStoreChange: () => void) => {
        const listener = controller.onChanged(onStoreChange);
        return () => listener.remove();
    }, [controller]);

    // the snapshot is the stored state itself, never a fresh object
    return useSyncExternalStore(subscribe, () => controller.state, () => controller.state);
}
