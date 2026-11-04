import { FormCatalogModule, IFormCatalogConfiguration } from "@forms/catalog";
import { IPrintingConfiguration, PrintingModule } from "@forms/printing";
import { IValueListsConfiguration, ValueListsModule } from "@forms/value-lists";
import { IModule, IModuleConfigurator, IServiceRegistration } from "@shrub/core";

import { DemoWarningService, IDemoWarningService } from "./services";

export const CATALOG_IDENTITY = {
    name: "Demo Warning",
    description: "A small warning built to try new functionality on before it goes into a real form: one page, with the number the host deals at the top.",
    version: "1.0"
} as const;

/** Defines the demo warning module. */
export class DemoWarningModule implements IModule {
    readonly name = "demo-warning-form";
    readonly dependencies = [FormCatalogModule, PrintingModule, ValueListsModule];

    configureServices(registration: IServiceRegistration): void {
        registration.register<IDemoWarningService, DemoWarningService>(IDemoWarningService, DemoWarningService);
    }

    async configure({ config }: IModuleConfigurator): Promise<void> {
        const { name, description, version } = CATALOG_IDENTITY;

        const valueLists = config.get<IValueListsConfiguration>(IValueListsConfiguration);
        const printing = config.get<IPrintingConfiguration>(IPrintingConfiguration);
        const catalog = config.get<IFormCatalogConfiguration>(IFormCatalogConfiguration);

        catalog.registerCatalogItem({
            name,
            description,
            type: "warning",
            version,
            load: () => Promise.all([
                import("./models/demo-warning-form"),
                import("./models/demo-warning-schema"),
                import("./components"),
                import("./value-lists")
            ]).then(([formModule, schemaModule, componentModule, valueListsModule]) => {
                for (const definition of valueListsModule.demoWarningValueLists) {
                    valueLists.registerList(definition);
                }

                printing.registerProfiles({ name, version }, [
                    {
                        id: "person",
                        name: "Person's copy",
                        description: "The warning, handed to the person warned.",
                        layout: "top-down",
                        pages: ["warning-page"]
                    }
                ]);

                new schemaModule.DemoWarningFormSchema();

                return {
                    ctor: formModule.DemoWarningFormModel,
                    schema: schemaModule.DemoWarningFormSchema,
                    component: componentModule.DemoWarningForm
                };
            })
        });
    }
}
