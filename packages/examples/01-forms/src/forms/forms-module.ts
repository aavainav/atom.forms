import { lazy } from "react";
import { IReportViewerOptionRegistrationService, ReportViewerModule } from "@forms/report-viewer";
import { IModuleBootstrapper, IWorkbenchConfiguration, WorkbenchModule } from "@forms/workbench";
import { IModule, IModuleConfigurator } from "@shrub/core";

import { formRoutes } from "../form-routes";
import { hasExampleHeldReport } from "../example-data";

/** Registers one route per catalog form, all rendered by the same component. */
export class FormsModule implements IModule {
    readonly name = "forms-routes";
    readonly dependencies = [ReportViewerModule, WorkbenchModule];

    async configure({ config, services }: IModuleConfigurator): Promise<void> {
        const workbench = config.get<IWorkbenchConfiguration>(IWorkbenchConfiguration);

        for (const { path } of formRoutes) {
            workbench.registerRoute({
                path,
                lazy: () => import("./form-route-page").then(module => ({ Component: module.default }))
            });
        }

        // a host's own option, registered after the built-ins
        const options = services.get<IReportViewerOptionRegistrationService>(IReportViewerOptionRegistrationService);
        options.registerOption({
            id: "load-test-data",
            title: "Load test data",
            Component: lazy(() => import("./load-test-data-option").then(m => ({ default: m.LoadTestDataOption }))),
            canShow: ({ form }) => hasExampleHeldReport({ name: form.name, version: form.version })
        });
    }
}

export const bootstrapper: IModuleBootstrapper = () => () => Promise.resolve(FormsModule);
