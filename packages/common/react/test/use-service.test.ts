import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { fake, renderHook } from "@common/testing";
import { createService, IService, IServiceCollection, ServiceMap } from "@shrub/core";

import { ServicesContext, useService, useServices } from "../src/index";

interface IGreeter {
    greet(): string;
}

interface IClock {
    now(): number;
}

const IGreeter = createService<IGreeter>("test-greeter");
const IClock = createService<IClock>("test-clock");

const greeter: IGreeter = { greet: () => "Hello" };
const clock: IClock = { now: () => 42 };

/** A service collection holding what it is given, watching what is asked of it. */
function collection(...entries: Array<[unknown, unknown]>) {
    const registry = new Map<unknown, unknown>(entries);
    const get = vi.fn((serviceOrKey: unknown) => registry.get(serviceOrKey));

    // the spy loses get's generic signature, so the fake calls it rather than being it
    return { get, services: fake(ServiceMap, { get: <T>(serviceOrKey: IService<T> | string) => get(serviceOrKey) as T }) };
}

/** Calls the hook from inside a component, within a services provider unless told otherwise. */
function renderHookIn<TResult>(hook: () => TResult, services?: IServiceCollection) {
    return renderHook(hook, services && (probe => createElement(ServicesContext.Provider, { value: services }, probe)));
}

describe("useServices", () => {
    it("answers the service collection of the provider it is rendered in", () => {
        const { services } = collection();

        expect(renderHookIn(() => useServices(), services).result.current).toBe(services);
    });

    it("throws when it is rendered outside of a provider", () => {
        const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

        try {
            expect(() => renderHookIn(() => useServices())).toThrow("useServices must be used within a ServicesProvider");
        } finally {
            error.mockRestore();
        }
    });
});

describe("useService", () => {
    it("answers the service the collection holds for the one asked for", () => {
        const { services } = collection([IGreeter, greeter]);

        expect(renderHookIn(() => useService<IGreeter>(IGreeter), services).result.current).toBe(greeter);
    });

    it("asks the collection for the service it is given, and no other", () => {
        const { get, services } = collection([IGreeter, greeter], [IClock, clock]);

        renderHookIn(() => useService<IClock>(IClock), services);

        expect(get).toHaveBeenCalledWith(IClock);
        expect(get).not.toHaveBeenCalledWith(IGreeter);
    });

    it("answers a different service for a different one asked for", () => {
        const { services } = collection([IGreeter, greeter], [IClock, clock]);

        expect(renderHookIn(() => useService<IGreeter>(IGreeter), services).result.current).toBe(greeter);
        expect(renderHookIn(() => useService<IClock>(IClock), services).result.current).toBe(clock);
    });

    it("answers the same service each time it is rendered", () => {
        const { services } = collection([IGreeter, greeter]);
        const hook = renderHookIn(() => useService<IGreeter>(IGreeter), services);

        hook.rerender();

        expect(hook.result.current).toBe(greeter);
    });

    it("throws when it is rendered outside of a provider", () => {
        const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

        try {
            expect(() => renderHookIn(() => useService<IGreeter>(IGreeter))).toThrow("useService must be used within a ServicesProvider");
        } finally {
            error.mockRestore();
        }
    });
});
