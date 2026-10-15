import { IFormMigration, SectionDefinition } from "@forms/core";

import { DemoCrashFormBase } from "../../../models/demo-crash-form-base";
import { EDITION } from "../edition";
import { DemoCrashMapper } from "../mapping/demo-crash-mapper";
import { IDemoCrashData } from "../mapping/demo-crash-data";
import { PlateTypeMigration } from "../migrations/plate-type-migration";
import { demoCrashValueLists } from "../value-lists";
import { DemoCrashFormSchema } from "./demo-crash-schema";
import { VehicleSectionModel } from "./unit-page/vehicle-section";

/** Rev. 10/2026 of the demo crash report: the plate type in place of the plate state. */
export class DemoCrashFormModel extends DemoCrashFormBase<IDemoCrashData> {
    public readonly mapper: DemoCrashMapper = new DemoCrashMapper();
    public readonly migrations: ReadonlyArray<IFormMigration> = [new PlateTypeMigration()];
    public readonly valueListIds: ReadonlyArray<string> = demoCrashValueLists.map(definition => definition.id);
    public readonly version: string = EDITION;

    /** The edition's own vehicle section, typed as this edition holds it, for what draws or maps the vehicle. */
    public readonly vehicleSection: SectionDefinition<VehicleSectionModel> = this.getSchema<DemoCrashFormSchema>().vehicleSection;
}
