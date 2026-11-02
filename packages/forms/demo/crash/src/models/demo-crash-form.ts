import { ICitationPrefillVehicle } from "@forms/core";

import { CATALOG_IDENTITY } from "../module";
import { DemoCrashMapper, IDemoCrashData } from "../mapping";
import { DemoCrashFormBase } from "./demo-crash-form-base";
import { UnitPageModel } from "./unit-page/unit-page";

/** Rev. 07/2024 of the demo crash report, its first edition. */
export class DemoCrashFormModel extends DemoCrashFormBase<IDemoCrashData> {
    public readonly mapper: DemoCrashMapper = new DemoCrashMapper();
    public readonly version: string = CATALOG_IDENTITY.version;

    /** The year, make, model, plate and plate state. */
    protected getCitationVehicle(unit: UnitPageModel): ICitationPrefillVehicle {
        const vehicle = unit.getVehicleSection();

        return {
            make: vehicle.getMake().getValue(),
            model: vehicle.getModel().getValue(),
            plate: this.text(vehicle.getPlate()),
            plateState: vehicle.getPlateState().getValue(),
            year: this.count(vehicle.getYear())
        };
    }
}
