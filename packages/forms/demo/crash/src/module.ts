import { FormCatalogModule, IFormCatalogConfiguration, ILoadedFormCatalogItem } from "@forms/catalog";
import { IPrintingConfiguration, PrintingModule } from "@forms/printing";
import { IValueListDefinition, IValueListsConfiguration, ValueListsModule } from "@forms/value-lists";
import { IModule, IModuleConfigurator, IServiceRegistration } from "@shrub/core";

import { EDITION as REVISION_2026_10 } from "./revisions/2026-10/edition";
import { DemoCrashService, IDemoCrashService } from "./services";

export const CATALOG_IDENTITY = {
    name: "Demo Crash Report",
    description: "A small crash report built to try new functionality on before it goes into a real form: the collision, a person and unit page for each vehicle, linked and numbered, and the narrative with its diagram.",
    version: "2024-07"
} as const;

/** What loading an edition resolves to: what the catalog needs, and the value lists the edition draws on. */
interface ILoadedEdition extends ILoadedFormCatalogItem {
    readonly valueLists: ReadonlyArray<IValueListDefinition>;
}

/** Defines the demo crash report module: one catalog item per edition, each loaded only when a report opens on it. */
export class DemoCrashModule implements IModule {
    readonly name = "demo-crash-form";
    readonly dependencies = [FormCatalogModule, PrintingModule, ValueListsModule];

    configureServices(registration: IServiceRegistration): void {
        registration.register<IDemoCrashService, DemoCrashService>(IDemoCrashService, DemoCrashService);
    }

    async configure({ config }: IModuleConfigurator): Promise<void> {
        this.registerEdition(config, CATALOG_IDENTITY.version, () => Promise.all([
            import("./models/demo-crash-form"),
            import("./models/demo-crash-schema"),
            import("./components"),
            import("./value-lists")
        ]).then(([formModule, schemaModule, componentModule, valueListsModule]) => ({
            ctor: formModule.DemoCrashFormModel,
            schema: schemaModule.DemoCrashFormSchema,
            component: componentModule.DemoCrashForm,
            valueLists: valueListsModule.demoCrashValueLists
        })));

        this.registerEdition(config, REVISION_2026_10, () => Promise.all([
            import("./revisions/2026-10/models/demo-crash-form"),
            import("./revisions/2026-10/models/demo-crash-schema"),
            import("./revisions/2026-10/components"),
            import("./revisions/2026-10/value-lists")
        ]).then(([formModule, schemaModule, componentModule, valueListsModule]) => ({
            ctor: formModule.DemoCrashFormModel,
            schema: schemaModule.DemoCrashFormSchema,
            component: componentModule.DemoCrashForm,
            valueLists: valueListsModule.demoCrashValueLists
        })));
    }

    /** Registers an edition: its lists, print profile and schema are set up the first time it is loaded. */
    private registerEdition(config: IModuleConfigurator["config"], version: string, load: () => Promise<ILoadedEdition>): void {
        const { name, description } = CATALOG_IDENTITY;

        const valueLists = config.get<IValueListsConfiguration>(IValueListsConfiguration);
        const printing = config.get<IPrintingConfiguration>(IPrintingConfiguration);
        const catalog = config.get<IFormCatalogConfiguration>(IFormCatalogConfiguration);

        catalog.registerCatalogItem({
            name,
            description,
            type: "crash",
            version,
            load: () => load().then(({ valueLists: lists, ...loaded }) => {
                // registering a list already registered replaces it, so editions sharing the base's lists can each register them
                for (const definition of lists) {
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

                new loaded.schema();

                return loaded;
            })
        });
    }
}
