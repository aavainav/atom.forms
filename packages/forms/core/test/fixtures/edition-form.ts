import { IReportData } from "../../src/mapping/data/report-data";
import { DefinitionFactory } from "../../src/models/definition-factory";
import { IFieldLocation } from "../../src/models/field-locator";
import { FormModel } from "../../src/models/form";
import { FormMigration } from "../../src/models/form-migration";

/** Rev. 07/2024's vehicle: a plate and the state that issued it. */
export interface IFirstEditionData {
    readonly plate?: string;
    readonly plateState?: string;
}

/** Rev. 10/2026's vehicle: the plate state gone, a plate type added. */
export interface ISecondEditionData {
    readonly plate?: string;
    readonly plateType?: string;
}

/** Rev. 01/2028's vehicle: the plate renamed to the plate number. */
export interface IThirdEditionData {
    readonly plateNumber?: string;
    readonly plateType?: string;
}

/** Drops the plate state, which has no place on Rev. 10/2026. */
export class PlateTypeMigration extends FormMigration<IFirstEditionData, ISecondEditionData> {
    public readonly changes = ["Plate State was removed from the vehicle.", "Plate Type was added to the vehicle."];
    public readonly from = "2024-07";
    public readonly to = "2026-10";

    public relocate(location: IFieldLocation): IFieldLocation | undefined {
        return location.field === "plate-state" ? undefined : location;
    }

    protected apply({ plateState, ...record }: IFirstEditionData & IReportData): ISecondEditionData & IReportData {
        return record;
    }
}

/** Renames the plate to the plate number; async, as a step that looks values up would be. */
export class PlateNumberMigration extends FormMigration<ISecondEditionData, IThirdEditionData> {
    public readonly changes = ["Plate was renamed Plate Number."];
    public readonly from = "2026-10";
    public readonly to = "2028-01";

    public relocate(location: IFieldLocation): IFieldLocation | undefined {
        return location.field === "plate" ? { ...location, field: "plate-number" } : location;
    }

    protected async apply({ plate, ...record }: ISecondEditionData & IReportData): Promise<IThirdEditionData & IReportData> {
        return { ...record, plateNumber: plate };
    }
}

/** A form on Rev. 01/2028 that can bring reports forward from either earlier edition. */
export class TestEditionForm extends FormModel<IThirdEditionData> {
    public readonly migrations = [new PlateTypeMigration(), new PlateNumberMigration()];
    public readonly name = "Edition Form";
    public readonly version = "2028-01";
}

DefinitionFactory.form("edition-form", TestEditionForm, {});

/** A report saved on the given edition, with the vehicle that edition holds. */
export function savedOn(version: string, vehicle: IFirstEditionData | ISecondEditionData | IThirdEditionData): IReportData {
    return { name: "Edition Form", status: "draft", type: "crash", version, ...vehicle };
}

/** The plate state, as review or a snapshot would point at it. */
export const plateState: IFieldLocation = { field: "plate-state", page: "unit-page", pageOrdinal: 0, section: "vehicle", sectionOrdinal: 0 };
/** The plate, as review or a snapshot would point at it. */
export const plate: IFieldLocation = { field: "plate", page: "unit-page", pageOrdinal: 0, section: "vehicle", sectionOrdinal: 0 };
