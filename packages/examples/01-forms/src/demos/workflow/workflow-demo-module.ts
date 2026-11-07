import { IModule, IModuleConfigurator } from "@shrub/core";
import { ReportViewerModule } from "@forms/report-viewer";

import { IAppConfiguration, IModuleBootstrapper, AppModule } from "../../app";

/** Registers a demo route that moves a report along its workflow: a crash report from draft to approved, and a citation from draft to issued. */
export class WorkflowDemoModule implements IModule {
    readonly name = "workflow-demo";
    readonly dependencies = [ReportViewerModule, AppModule];

    async configure({ config }: IModuleConfigurator): Promise<void> {
        config.get<IAppConfiguration>(IAppConfiguration).registerRoute({
            path: "demo/workflow",
            lazy: () => import("./workflow-demo-page").then(module => ({ Component: module.default }))
        });
    }
}

export const bootstrapper: IModuleBootstrapper = () => () => Promise.resolve(WorkflowDemoModule);
