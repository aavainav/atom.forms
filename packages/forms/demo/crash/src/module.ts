import { FormCatalogModule, IFormCatalogConfiguration } from "@forms/catalog";
import { IPrintingConfiguration, PrintingModule } from "@forms/printing";
import { IValueListsConfiguration, ValueListsModule } from "@forms/value-lists";
import { IModule, IModuleConfigurator, IServiceRegistration } from "@shrub/core";

import { DemoCrashService, IDemoCrashService } from "./services";

export const CATALOG_IDENTITY = {
    name: "Demo Crash Report",
    description: "A small crash report built to try new functionality on before it goes into a real form: the collision, a person and unit page for each vehicle, linked and numbered, and the narrative with its diagram.",
    version: "2024-07"
} as const;

/** Defines the demo crash report module. */
export class DemoCrashModule implements IModule {
    readonly name = "demo-crash-form";
    readonly dependencies = [FormCatalogModule, PrintingModule, ValueListsModule];

    configureServices(registration: IServiceRegistration): void {
        registration.register<IDemoCrashService, DemoCrashService>(IDemoCrashService, DemoCrashService);
    }

    async configure({ config }: IModuleConfigurator): Promise<void> {
        const { name, description, version } = CATALOG_IDENTITY;

        const valueLists = config.get<IValueListsConfiguration>(IValueListsConfiguration);
        const printing = config.get<IPrintingConfiguration>(IPrintingConfiguration);
        const catalog = config.get<IFormCatalogConfiguration>(IFormCatalogConfiguration);

        catalog.registerCatalogItem({
            name,
            description,
            type: "crash",
            version,
            load: () => Promise.all([
                import("./models/demo-crash-form"),
                import("./models/demo-crash-schema"),
                import("./components"),
                import("./value-lists")
            ]).then(([formModule, schemaModule, componentModule, valueListsModule]) => {
                for (const definition of valueListsModule.demoCrashValueLists) {
                    valueLists.registerList(definition);
                }

                printing.registerProfiles({ name, version }, [
                    {
                        id: "report",
                        name: "Crash report",
                        description: "Every page, each person beside their unit, filed with the state.",
                        layout: "top-down",
                        pages: ["collision-page", "person-page", "unit-page", "narrative-page"]
                    }
                ]);

                new schemaModule.DemoCrashFormSchema();

                return {
                    ctor: formModule.DemoCrashFormModel,
                    schema: schemaModule.DemoCrashFormSchema,
                    component: componentModule.DemoCrashForm
                };
            })
        });
    }
}
