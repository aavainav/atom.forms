import { act, createElement, ReactElement } from "react";
import { createRoot } from "react-dom/client";

import { track } from "./mounted";

export interface IRenderedHook<TResult> {
    /** What the hook answered the last time it ran. */
    readonly result: { readonly current: TResult };

    /** How many times the component calling the hook has rendered. */
    renders(): number;
    /** Renders again, calling a different hook when one is given. */
    rerender(hook?: () => TResult): void;
    /** Removes the component, letting its effects clean up. */
    unmount(): void;
}

/** Calls a hook inside a component, taken down after the test; `wrap` puts that component inside what the hook needs, such as a provider. Needs a `jsdom` environment. */
export function renderHook<TResult>(hook: () => TResult, wrap: (probe: ReactElement) => ReactElement = probe => probe): IRenderedHook<TResult> {
    let current = hook;
    let renders = 0;
    const result = { current: undefined as TResult };

    function Probe(): null {
        renders += 1;
        result.current = current();

        return null;
    }

    const root = createRoot(document.createElement("div"));
    act(() => root.render(wrap(createElement(Probe))));

    return {
        result,
        renders: () => renders,
        rerender: next => {
            current = next ?? current;
            act(() => root.render(wrap(createElement(Probe))));
        },
        unmount: track(() => act(() => root.unmount()))
    };
}
