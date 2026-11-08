import { IService, IServiceCollection } from "@shrub/core";

import { IReportViewerSetup } from "../../src/setup";

/** A setup over the services given, as `setupReportViewer` would answer with them. */
export function fakeSetup(services: IServiceCollection): IReportViewerSetup {
    return {
        services,
        dispose: () => Promise.resolve(),
        get: <T>(service: IService<T>) => services.get<T>(service)
    };
}
