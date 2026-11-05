import { IDemoCrashData, IDemoCrashUnitData } from "../../../../src/revisions/2026-10/mapping/demo-crash-data";
import { collision, narrative, person, unit as baseUnit } from "../../../fixtures/data";

/** A Rev. 10/2026 unit, a value in every field: the base's, the plate type in place of the plate state. */
export const unit: Required<IDemoCrashUnitData> = {
    unitHeaderUnitId: baseUnit.unitHeaderUnitId,
    unitHeaderUnitNumber: baseUnit.unitHeaderUnitNumber,
    vehicleMake: baseUnit.vehicleMake,
    vehicleModel: baseUnit.vehicleModel,
    vehiclePlate: baseUnit.vehiclePlate,
    vehiclePlateType: { value: "PC", description: "PASSENGER CAR" },
    vehicleYear: baseUnit.vehicleYear,
    violations: baseUnit.violations
};

/** The whole Rev. 10/2026 report, a value in every field. */
export const data: Required<IDemoCrashData> = { ...collision, ...narrative, persons: [person], units: [unit] };
