import { IModule, IServiceRegistration } from "@shrub/core";

import { IValidationService, ValidationService } from "./services";

/** Registers the service a report is checked against its rules through. */
export class ValidationModule implements IModule {
    readonly name = "validation";

    configureServices(registration: IServiceRegistration): void {
        registration.register<IValidationService, ValidationService>(IValidationService, ValidationService);
    }
}
