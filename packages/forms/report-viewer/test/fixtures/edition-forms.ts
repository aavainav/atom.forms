import { defineWorkflow, FormDefinition, FormMigration, FormModel, IFieldLocation, IReportData } from "@forms/core";
import { IFormCatalogItem, IFormCatalogService } from "@forms/catalog";

/** Edition 1's record: a plate and the state that issued it. */
interface IFirstEditionData {
    readonly plate?: string;
    readonly plateState?: string;
}

/** Edition 2's record: the plate renamed to the plate number, the state gone. */
interface ISecondEditionData {
    readonly plateNumber?: string;
}

/** A workflow whose approved status is locked, which makes an approved report a finished one. */
const workflow = defineWorkflow({ id: "edition-workflow", locks: { approved: form => form }, transitions: {}, version: "1" });

/** Moves a report from edition 1 to edition 2: the plate is renamed, and the plate state dropped. */
export class PlateNumberMigration extends FormMigration<IFirstEditionData, ISecondEditionData> {
    public readonly changes = ["Plate was renamed Plate Number.", "Plate State was removed."];
    public readonly from = "2024-07";
    public readonly to = "2026-10";

    public relocate(location: IFieldLocation): IFieldLocation | undefined {
        if (location.field === "plate-state") {
            return undefined;
        }

        return location.field === "plate" ? { ...location, field: "plate-number" } : location;
    }

    protected apply({ plate, plateState, ...record }: IFirstEditionData & IReportData): ISecondEditionData & IReportData {
        return { ...record, plateNumber: plate };
    }
}

/** The first edition, which a finished report stays on. */
export class FirstEditionForm extends FormModel<IFirstEditionData> {
    public readonly name: string = "Edition";
    public readonly version: string = "2024-07";
    public readonly workflow = workflow;
}

/** The latest edition, which brings an unfinished first-edition report forward. */
export class SecondEditionForm extends FormModel<ISecondEditionData> {
    public readonly migrations = [new PlateNumberMigration()];
    public readonly name: string = "Edition";
    public readonly version: string = "2026-10";
    public readonly workflow = workflow;
}

// registered once, since a form class finds its definition by constructor
new FormDefinition("first-edition-form", FirstEditionForm, {});
new FormDefinition("second-edition-form", SecondEditionForm, {});

/** A catalog item for one edition, which loads the given form class. */
function editionItem(version: string, ctor: typeof FirstEditionForm | typeof SecondEditionForm): IFormCatalogItem {
    return { name: "Edition", description: "", type: "none", version, load: async () => ({ ctor, schema: class { }, component: (() => null) as never }) };
}

const editions = [editionItem("2024-07", FirstEditionForm), editionItem("2026-10", SecondEditionForm)];

/** A catalog holding both editions, answering the named one or, when none is named, the latest. */
export const editionCatalog: IFormCatalogService = {
    catalogItems: new Map(),
    get: async ({ version }) => {
        const item = editions.find(edition => edition.version === version) ?? editions[editions.length - 1];
        return { ...item, ...(await item.load()) };
    },
    getLatestVersions: async () => new Map([["Edition", editions[editions.length - 1]]])
};

/** A first-edition report as it was saved. */
export function savedOnFirstEdition(): IReportData {
    return { name: "Edition", status: "draft", type: "none", version: "2024-07", plate: "ABC 123", plateState: "SC" };
}
