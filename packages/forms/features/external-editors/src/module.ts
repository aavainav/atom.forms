import { IModule, IServiceRegistration } from "@shrub/core";

import { IExternalEditorService, ExternalEditorService } from "./services";

/** Registers the service holding the host's third-party editors. */
export class ExternalEditorsModule implements IModule {
    readonly name = "external-editors";

    configureServices(registration: IServiceRegistration): void {
        registration.register<IExternalEditorService, ExternalEditorService>(IExternalEditorService, ExternalEditorService);
    }
}
