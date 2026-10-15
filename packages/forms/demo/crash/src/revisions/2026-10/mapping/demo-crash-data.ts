import { IOptionValue } from "@forms/core";

import { IDemoCrashData as IBaseCrashData, IDemoCrashUnitData as IBaseUnitData } from "../../../mapping/demo-crash-data";

/** One unit page on Rev. 10/2026: the plate state gone, a plate type added. */
export interface IDemoCrashUnitData extends Omit<IBaseUnitData, "vehiclePlateState"> {
    /** "Plate Type", from the vehicle section. */
    readonly vehiclePlateType?: IOptionValue;
}

/** Rev. 10/2026's data contract: the base's, with its own unit records. */
export interface IDemoCrashData extends Omit<IBaseCrashData, "units"> {
    /** A record per unit page, in page order. */
    readonly units?: ReadonlyArray<IDemoCrashUnitData>;
}
