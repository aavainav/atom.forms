import { IService, IServiceCollection } from "@shrub/core";

import { IReportEditorSetup } from "../../src/setup";

/** A setup over the services given, as `setupReportEditor` would answer with them. */
export function fakeSetup(services: IServiceCollection): IReportEditorSetup {
    return {
        services,
        dispose: () => Promise.resolve(),
        get: <T>(service: IService<T>) => services.get<T>(service)
    };
}
