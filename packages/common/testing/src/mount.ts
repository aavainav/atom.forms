import { act, ReactElement } from "react";
import { createRoot } from "react-dom/client";

import { track } from "./mounted";

/** A mounted element: where it was drawn, and how to draw it again or take it down early. */
export interface IMounted {
    readonly container: HTMLElement;

    /** Draws another element into the same root, as a parent re-rendering it would. */
    render(element: ReactElement): void;
    /** Takes it down now rather than after the test, for a test about what happens once it is gone. */
    unmount(): void;
}

/** Draws an element into a container attached to the document, which a portal or a lookup by id needs; taken down after the test. */
export function mount(element: ReactElement): IMounted {
    const container = document.createElement("div");
    document.body.append(container);

    const root = createRoot(container);
    act(() => root.render(element));

    const unmount = track(() => {
        act(() => root.unmount());
        container.remove();
    });

    return {
        container,
        render: next => act(() => root.render(next)),
        unmount
    };
}
