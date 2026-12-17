import { IModule, IModuleInitializer, IServiceRegistration } from "@shrub/core";

import { IPrintingOptions } from "./options";
import { IPrintService, PrintService } from "./services";

/** Registers the print service; each form declares its own copies, and one declaring none prints every page. */
export class PrintingModule implements IModule {
    readonly name = "printing";

    initialize(init: IModuleInitializer): void {
        init.settings.bindToOptions<IPrintingOptions>(IPrintingOptions);
    }

    configureServices(registration: IServiceRegistration): void {
        registration.register<IPrintService, PrintService>(IPrintService, PrintService);
    }
}
