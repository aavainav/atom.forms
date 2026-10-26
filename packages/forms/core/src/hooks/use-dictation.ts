import { RefObject, useEffect, useRef } from "react";

import { dictationEvent, IDictationEventDetail } from "../controllers/dictation-controller";

/** Puts spoken text into a box, or empties it for undefined, answering whether it fit. */
export type Dictate = (text: string | undefined) => Promise<boolean>;

/** Puts what was spoken into a box: while it can take dictation, it answers the dictation event on its element. `text` is undefined to empty it. */
export function useDictation(elementRef: RefObject<HTMLElement | null>, isEnabled: boolean, dictate: Dictate): void {
    // read when the event comes, so it calls the box's latest handler
    const dictateRef = useRef(dictate);
    dictateRef.current = dictate;

    useEffect(() => {
        const element = elementRef.current;

        if (!element || !isEnabled) {
            return;
        }

        const listener = (event: CustomEvent<IDictationEventDetail>): void => {
            event.detail.respond(dictateRef.current(event.detail.text));
        };

        element.addEventListener(dictationEvent, listener);
        return () => element.removeEventListener(dictationEvent, listener);
    }, [elementRef, isEnabled]);
}
