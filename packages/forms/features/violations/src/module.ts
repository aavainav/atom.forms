import { FormCatalogModule } from "@forms/catalog";
import { IFormIdentity } from "@forms/core";
import { createConfig, IModule, IModuleConfigurator, IModuleInitializer, IServiceRegistration, SingletonServiceFactory } from "@shrub/core";

import { IViolationBinding, IViolationListDefinition } from "./models";
import { IViolationRegistrationService, IViolationSelectorService, IViolationService, ViolationSelectorService, ViolationService } from "./services";
import { standardViolationLists } from "./violations";

export const IViolationsConfiguration = createConfig<IViolationsConfiguration>();
export interface IViolationsConfiguration {
    /** Registers a violation list; one registered over an existing id replaces it. */
    registerList: (definition: IViolationListDefinition) => void;
    /** Registers how the identified form takes the violations chosen in the selector. */
    registerViolations: (identity: IFormIdentity, binding: IViolationBinding) => void;
}

/** Owns the violation registry and the selector; which forms get it is the catalog item's `violationListId`. */
export class ViolationsModule implements IModule {
    readonly name = "forms-violations";
    readonly dependencies = [FormCatalogModule];

    initialize(init: IModuleInitializer): void {
        init.config(IViolationsConfiguration).register(({ services }: IModuleConfigurator) => ({
            registerList: definition => services.get<IViolationRegistrationService>(IViolationRegistrationService).registerList(definition),
            registerViolations: (identity, binding) => services.get<IViolationRegistrationService>(IViolationRegistrationService).registerViolations(identity, binding)
        }));
    }

    configureServices(registration: IServiceRegistration): void {
        registration.register<IViolationSelectorService, ViolationSelectorService>(IViolationSelectorService, ViolationSelectorService);

        const violationServiceFactory = new SingletonServiceFactory(ViolationService);
        registration.registerSingleton<IViolationService, ViolationService>(IViolationService, violationServiceFactory);
        registration.registerSingleton<IViolationRegistrationService, ViolationService>(IViolationRegistrationService, violationServiceFactory);
    }

    configure({ services }: IModuleConfigurator): void {
        // bundled lists go in first, so a later module can register over them
        const registration = services.get<IViolationRegistrationService>(IViolationRegistrationService);

        for (const definition of standardViolationLists) {
            registration.registerList(definition);
        }
    }
}
