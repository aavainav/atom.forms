import { useCallback, useSyncExternalStore } from "react";
import { IEvent } from "@common/event-emitter";

/** Re-renders with what `read` answers whenever `event` fires and `accept`, when given, takes its args; `read` must return a stored value, never a fresh object. */
export function useEventValue<T, TArgs = void>(event: IEvent<TArgs>, read: () => T, accept?: (args: TArgs) => boolean): T {
    // keyed on the event and the filter, so React subscribes again only when either changes
    const subscribe = useCallback((onStoreChange: () => void) => {
        const listener = event(args => {
            if (!accept || accept(args)) {
                onStoreChange();
            }
        });
        return () => listener.remove();
    }, [event, accept]);

    return useSyncExternalStore(subscribe, read, read);
}
