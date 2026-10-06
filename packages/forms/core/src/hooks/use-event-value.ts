import { useCallback, useSyncExternalStore } from "react";
import { IEvent } from "@common/event-emitter";

/** Re-renders with what `read` answers whenever `event` fires; `read` must return a stored value, never a fresh object. */
export function useEventValue<T, TArgs = void>(event: IEvent<TArgs>, read: () => T): T {
    // keyed on the event, which an emitter creates once, so React subscribes once
    const subscribe = useCallback((onStoreChange: () => void) => {
        const listener = event(onStoreChange);
        return () => listener.remove();
    }, [event]);

    return useSyncExternalStore(subscribe, read, read);
}
