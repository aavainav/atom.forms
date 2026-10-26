import { useCallback, useSyncExternalStore } from "react";
import { IEvent } from "@common/event-emitter";

/** Whether an event's args are ones to answer anew for. */
export type AcceptEvent<TArgs> = (args: TArgs) => boolean;

/** Tells React the store changed, so it reads it again. */
type NotifyStoreChange = () => void;

/** Reads the value an event's source holds now; a stored value, never a fresh object. */
export type ReadEventValue<T> = () => T;

/** Re-renders with what `read` answers whenever `event` fires and `accept`, when given, takes its args; `read` must return a stored value, never a fresh object. */
export function useEventValue<T, TArgs = void>(event: IEvent<TArgs>, read: ReadEventValue<T>, accept?: AcceptEvent<TArgs>): T {
    // keyed on the event and the filter, so React subscribes again only when either changes
    const subscribe = useCallback((onStoreChange: NotifyStoreChange) => {
        const listener = event(args => {
            if (!accept || accept(args)) {
                onStoreChange();
            }
        });
        return () => listener.remove();
    }, [event, accept]);

    return useSyncExternalStore(subscribe, read, read);
}
