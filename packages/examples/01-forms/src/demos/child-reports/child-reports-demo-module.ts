import { IModule, IModuleConfigurator } from "@shrub/core";
import { ReportViewerModule } from "@forms/report-viewer";

import { IAppConfiguration, IModuleBootstrapper, AppModule } from "../../app";

/** Registers a demo route showing the report the viewer builds when one is created for a person on a crash, as the host is handed it. */
export class ChildReportsDemoModule implements IModule {
    readonly name = "child-reports-demo";
    readonly dependencies = [ReportViewerModule, AppModule];

    async configure({ config }: IModuleConfigurator): Promise<void> {
        config.get<IAppConfiguration>(IAppConfiguration).registerRoute({
            path: "demo/child-reports",
            lazy: () => import("./child-reports-demo-page").then(module => ({ Component: module.default }))
        });
    }
}

export const bootstrapper: IModuleBootstrapper = () => () => Promise.resolve(ChildReportsDemoModule);
