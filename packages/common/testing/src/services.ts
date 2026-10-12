import { IService, IServiceCollection, ServiceMap } from "@shrub/core";

import { fake } from "./fake";

/** A service collection answering only the services given, each by its key; enough for a component that resolves a few. */
export function fakeServices(services: ReadonlyArray<readonly [unknown, unknown]>): IServiceCollection {
    const registry = new Map<unknown, unknown>(services);

    // the registry holds whatever each test hands it, so the caller vouches for what each key answers
    return fake(ServiceMap, { get: <T>(serviceOrKey: IService<T> | string) => registry.get(serviceOrKey) as T });
}
