import { FormMigration, IFieldLocation, IReportData } from "@forms/core";

import { IDemoCrashData as IBaseCrashData } from "../../../mapping/demo-crash-data";
import { IDemoCrashData } from "../mapping/demo-crash-data";
import { EDITION } from "../edition";

/** Brings a Rev. 07/2024 report to Rev. 10/2026: the plate state is dropped, and the plate type starts empty. */
export class PlateTypeMigration extends FormMigration<IBaseCrashData, IDemoCrashData> {
    public readonly changes = ["Plate State was removed from the vehicle.", "Plate Type was added to the vehicle."];
    public readonly from = "2024-07";
    public readonly to = EDITION;

    /** A comment on the plate state has nowhere to go; every other field kept its place. */
    public relocate(location: IFieldLocation): IFieldLocation | undefined {
        return location.section === "vehicle-section" && location.field === "vehicle-plate-state" ? undefined : location;
    }

    protected apply(record: IBaseCrashData & IReportData): IDemoCrashData & IReportData {
        return { ...record, units: record.units?.map(({ vehiclePlateState, ...unit }) => unit) };
    }
}
