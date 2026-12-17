import { FormCatalogModule, IFormCatalogConfiguration } from "@forms/catalog";
import { IViolationsConfiguration, ViolationsModule } from "@forms/feature-violations";
import { IValueListsConfiguration, ValueListsModule } from "@forms/value-lists";
import { IModule, IModuleConfigurator, IServiceRegistration } from "@shrub/core";

import { DemoCitationService, IDemoCitationService } from "./services";

export const CATALOG_IDENTITY = {
    name: "Demo Citation",
    description: "A small citation built to try new functionality on before it goes into a real form: a page per violation, sharing the violator, vehicle and officer, and a notice page with the court.",
    version: "1.0"
} as const;

/** Defines the demo citation module. */
export class DemoCitationModule implements IModule {
    readonly name = "demo-citation-form";
    readonly dependencies = [FormCatalogModule, ValueListsModule, ViolationsModule];

    configureServices(registration: IServiceRegistration): void {
        registration.register<IDemoCitationService, DemoCitationService>(IDemoCitationService, DemoCitationService);
    }

    async configure({ config, services }: IModuleConfigurator): Promise<void> {
        const { name, description, version } = CATALOG_IDENTITY;

        const valueLists = config.get<IValueListsConfiguration>(IValueListsConfiguration);
        const violations = config.get<IViolationsConfiguration>(IViolationsConfiguration);
        const catalog = config.get<IFormCatalogConfiguration>(IFormCatalogConfiguration);

        catalog.registerCatalogItem({
            name,
            description,
            type: "citation",
            version,
            load: () => Promise.all([
                import("./models/demo-citation-form"),
                import("./models/demo-citation-schema"),
                import("./components"),
                import("./value-lists"),
                import("./violations")
            ]).then(([formModule, schemaModule, componentModule, valueListsModule, violationsModule]) => {
                for (const definition of valueListsModule.demoCitationValueLists) {
                    valueLists.registerList(definition);
                }

                for (const definition of violationsModule.demoCitationViolationLists) {
                    violations.registerList(definition);
                }

                violations.registerViolations({ name, version }, {
                    listId: violationsModule.DemoCitationViolationListId.violation,
                    pageName: "citation-page",
                    apply: (controllers, chosen) => services.get<IDemoCitationService>(IDemoCitationService).applyViolations(controllers, chosen, formModule.DemoCitationFormModel),
                    getApplied: (controllers, all) => services.get<IDemoCitationService>(IDemoCitationService).getAppliedViolations(controllers, all, formModule.DemoCitationFormModel)
                });

                new schemaModule.DemoCitationFormSchema();

                return {
                    ctor: formModule.DemoCitationFormModel,
                    schema: schemaModule.DemoCitationFormSchema,
                    component: componentModule.DemoCitationForm
                };
            })
        });
    }
}
