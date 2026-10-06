// @vitest-environment jsdom
import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { EventEmitter } from "@common/event-emitter";

import { useEventValue } from "../../src/hooks/use-event-value";
import { cleanupHooks, renderHook } from "../fixtures/render-hook";

afterEach(cleanupHooks);

/** A store holding one value behind an event, as a controller does. */
class Store<T> {
    private readonly changed = new EventEmitter("changed");

    constructor(public value: T) { }

    get onChanged() {
        return this.changed.event;
    }

    get listeners() {
        return this.changed.count;
    }

    set(value: T): void {
        this.value = value;
        void this.changed.emit();
    }
}

describe("useEventValue", () => {
    it("answers what read returns", () => {
        const store = new Store({ name: "first" });

        const hook = renderHook(() => useEventValue(store.onChanged, () => store.value));

        expect(hook.result.current).toBe(store.value);
    });

    it("answers the new value when the event fires", () => {
        const store = new Store({ name: "first" });
        const hook = renderHook(() => useEventValue(store.onChanged, () => store.value));
        const next = { name: "second" };

        act(() => store.set(next));

        expect(hook.result.current).toBe(next);
    });

    it("does not render again when the event fires with the same value", () => {
        const store = new Store({ name: "first" });
        const hook = renderHook(() => useEventValue(store.onChanged, () => store.value));
        const rendersBefore = hook.renders();

        act(() => store.set(store.value));

        expect(hook.renders()).toBe(rendersBefore);
    });

    it("subscribes once, and stops listening on unmount", () => {
        const store = new Store({ name: "first" });
        const hook = renderHook(() => useEventValue(store.onChanged, () => store.value));

        hook.rerender();
        expect(store.listeners).toBe(1);

        hook.unmount();
        expect(store.listeners).toBe(0);
    });

    it("listens to the event it is handed now when given another", () => {
        const first = new Store("first");
        const second = new Store("second");
        const hook = renderHook(() => useEventValue(first.onChanged, () => first.value));

        hook.rerender(() => useEventValue(second.onChanged, () => second.value));
        act(() => second.set("changed"));

        expect(hook.result.current).toBe("changed");
        expect(first.listeners).toBe(0);
    });
});
