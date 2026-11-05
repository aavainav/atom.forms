import { FieldMapper, FormValues } from "@forms/core";

import { UnitPageModel } from "../../models/unit-page/unit-page";
import { IDemoCrashUnitData } from "../demo-crash-data";
import { ViolationsMapper } from "./violations-mapper";

/** Maps a unit page, its vehicle and violation rows included, to and from its unit record. */
export class UnitPageMapper extends FieldMapper {
    private readonly violations: ViolationsMapper = new ViolationsMapper();

    public extract(page: UnitPageModel): IDemoCrashUnitData {
        const header = page.getUnitHeaderSection();
        const vehicle = page.getVehicleSection();
        const data: FormValues<IDemoCrashUnitData> = {};

        this.read(data, "unitHeaderUnitId", header.getUnitId());
        this.read(data, "unitHeaderUnitNumber", header.getUnitNumber());
        this.read(data, "vehicleMake", vehicle.getMake());
        this.read(data, "vehicleModel", vehicle.getModel());
        this.read(data, "vehiclePlate", vehicle.getPlate());
        this.read(data, "vehiclePlateState", vehicle.getPlateState());
        this.read(data, "vehicleYear", vehicle.getYear());
        data.violations = this.violations.extract(page.getViolationsSection());

        return data;
    }

    public populate(page: UnitPageModel, data: IDemoCrashUnitData): UnitPageModel {
        const header = page.getUnitHeaderSection();
        const vehicle = page.getVehicleSection();

        const updatedHeader = this.write(this.write(header, header.unitId, data, "unitHeaderUnitId"), header.unitNumber, data, "unitHeaderUnitNumber");

        let updatedVehicle = this.write(vehicle, vehicle.make, data, "vehicleMake");
        updatedVehicle = this.write(updatedVehicle, vehicle.model, data, "vehicleModel");
        updatedVehicle = this.write(updatedVehicle, vehicle.plate, data, "vehiclePlate");
        updatedVehicle = this.write(updatedVehicle, vehicle.plateState, data, "vehiclePlateState");
        updatedVehicle = this.write(updatedVehicle, vehicle.year, data, "vehicleYear");

        return page
            .set(page.unitHeaderSection, updatedHeader)
            .set(page.vehicleSection, updatedVehicle)
            .set(page.violationsSection, this.violations.populate(page.getViolationsSection(), data.violations));
    }
}
