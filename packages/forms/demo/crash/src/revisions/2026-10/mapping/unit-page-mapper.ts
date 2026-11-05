import { FieldMapper, FormValues } from "@forms/core";

import { ViolationsMapper } from "../../../mapping/pages/violations-mapper";
import { UnitPageModel } from "../../../models/unit-page/unit-page";
import { VehicleSectionModel } from "../models/unit-page/vehicle-section";
import { IDemoCrashUnitData } from "./demo-crash-data";

/** Maps a Rev. 10/2026 unit page, its vehicle and the base's violation rows included, to and from its unit record. */
export class UnitPageMapper extends FieldMapper {
    private readonly violations: ViolationsMapper = new ViolationsMapper();

    public extract(page: UnitPageModel): IDemoCrashUnitData {
        const header = page.getUnitHeaderSection();
        const vehicle = page.get<VehicleSectionModel>(page.vehicleSection);
        const data: FormValues<IDemoCrashUnitData> = {};

        this.read(data, "unitHeaderUnitId", header.getUnitId());
        this.read(data, "unitHeaderUnitNumber", header.getUnitNumber());
        this.read(data, "vehicleMake", vehicle.getMake());
        this.read(data, "vehicleModel", vehicle.getModel());
        this.read(data, "vehiclePlate", vehicle.getPlate());
        this.read(data, "vehiclePlateType", vehicle.getPlateType());
        this.read(data, "vehicleYear", vehicle.getYear());
        data.violations = this.violations.extract(page.getViolationsSection());

        return data;
    }

    public populate(page: UnitPageModel, data: IDemoCrashUnitData): UnitPageModel {
        const header = page.getUnitHeaderSection();
        const vehicle = page.get<VehicleSectionModel>(page.vehicleSection);

        const updatedHeader = this.write(this.write(header, header.unitId, data, "unitHeaderUnitId"), header.unitNumber, data, "unitHeaderUnitNumber");

        let updatedVehicle = this.write(vehicle, vehicle.make, data, "vehicleMake");
        updatedVehicle = this.write(updatedVehicle, vehicle.model, data, "vehicleModel");
        updatedVehicle = this.write(updatedVehicle, vehicle.plate, data, "vehiclePlate");
        updatedVehicle = this.write(updatedVehicle, vehicle.plateType, data, "vehiclePlateType");
        updatedVehicle = this.write(updatedVehicle, vehicle.year, data, "vehicleYear");

        return page
            .set(page.unitHeaderSection, updatedHeader)
            .set(page.vehicleSection, updatedVehicle)
            .set(page.violationsSection, this.violations.populate(page.getViolationsSection(), data.violations));
    }
}
