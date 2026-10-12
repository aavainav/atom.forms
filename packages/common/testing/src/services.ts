import { IServiceCollection } from "@shrub/core";

/** A service collection answering only the services given, each by its key; enough for a component that resolves a few. */
export function fakeServices(services: ReadonlyArray<readonly [unknown, unknown]>): IServiceCollection {
    const registry = new Map<unknown, unknown>(services);

    return { get: (service: unknown) => registry.get(service) } as IServiceCollection;
}
