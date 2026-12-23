import { FormMigration, IFieldLocation, IReportData } from "@forms/core";

/** Edition 1's record: a plate and the state that issued it. */
interface IFirstEditionData {
    readonly plate?: string;
    readonly plateState?: string;
}

/** Edition 2's record: the plate renamed to the plate number, the state gone. */
interface ISecondEditionData {
    readonly plateNumber?: string;
}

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
