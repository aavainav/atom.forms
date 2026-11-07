import { IModule, IModuleConfigurator } from "@shrub/core";
import { ReportViewerModule } from "@forms/report-viewer";

import { IAppConfiguration, IModuleBootstrapper, AppModule } from "../../app";

/** Registers a demo route that switches a form between the paper and wizard layouts. */
export class LayoutDemoModule implements IModule {
    readonly name = "layout-demo";
    readonly dependencies = [ReportViewerModule, AppModule];

    async configure({ config }: IModuleConfigurator): Promise<void> {
        config.get<IAppConfiguration>(IAppConfiguration).registerRoute({
            path: "demo/layout",
            lazy: () => import("./layout-demo-page").then(module => ({ Component: module.default }))
        });
    }
}

export const bootstrapper: IModuleBootstrapper = () => () => Promise.resolve(LayoutDemoModule);
