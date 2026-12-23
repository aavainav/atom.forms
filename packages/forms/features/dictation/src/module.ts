import { IModule, IServiceRegistration } from "@shrub/core";

import { IDictationService, DictationService } from "./services";

/** Registers the service holding the host's recognizer; the dictation controller registers itself with core. */
export class DictationModule implements IModule {
    readonly name = "dictation";

    configureServices(registration: IServiceRegistration): void {
        registration.register<IDictationService, DictationService>(IDictationService, DictationService);
    }
}
