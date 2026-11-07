import { IModule, IModuleConfigurator } from "@shrub/core";
import { ReportViewerModule } from "@forms/report-viewer";

import { IAppConfiguration, IModuleBootstrapper, AppModule } from "../app";

/** Registers the sandbox home as the root's index route, listing every catalog form and the demos. */
export class HomeModule implements IModule {
    readonly name = "home";
    readonly dependencies = [ReportViewerModule, AppModule];

    async configure({ config }: IModuleConfigurator): Promise<void> {
        config.get<IAppConfiguration>(IAppConfiguration).registerRoute({
            index: true,
            lazy: () => import("./home-page").then(module => ({ Component: module.default }))
        });
    }
}

export const bootstrapper: IModuleBootstrapper = () => () => Promise.resolve(HomeModule);
