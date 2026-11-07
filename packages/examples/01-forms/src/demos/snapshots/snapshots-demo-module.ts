import { IModule, IModuleConfigurator } from "@shrub/core";
import { ReportViewerModule } from "@forms/report-viewer";

import { IAppConfiguration, IModuleBootstrapper, AppModule } from "../../app";

/** Registers a demo route showing how the report as the officer left it is kept, offered, expired and cleared. */
export class SnapshotsDemoModule implements IModule {
    readonly name = "snapshots-demo";
    readonly dependencies = [ReportViewerModule, AppModule];

    async configure({ config }: IModuleConfigurator): Promise<void> {
        config.get<IAppConfiguration>(IAppConfiguration).registerRoute({
            path: "demo/snapshots",
            lazy: () => import("./snapshots-demo-page").then(module => ({ Component: module.default }))
        });
    }
}

export const bootstrapper: IModuleBootstrapper = () => () => Promise.resolve(SnapshotsDemoModule);
