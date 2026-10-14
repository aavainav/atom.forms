import { IImportableVehicle, IVehicleDropzone, VehicleDropzone, VehicleDropzoneFields } from "@forms/core";
import { DemoCrashFormSchema } from "../../demo-crash-schema";
import { UnitPageModel } from "../unit-page";
import { VehicleSectionModel } from "../vehicle-section";

export interface IUnitPageVehicleDropzone extends IVehicleDropzone {
}

/** A vehicle dropped onto the unit page. Make and model are coded boxes, so the drop holds their names until the service resolves them to codes -- see `IDemoCrashService.resolveVehicleDropzone`. */
export class UnitPageVehicleDropzone extends VehicleDropzone implements IUnitPageVehicleDropzone {
    constructor(page: UnitPageModel, schema: DemoCrashFormSchema) {
        const section = page.get<VehicleSectionModel>(schema.vehicleSection);

        super(page, section, section.getMake(), section.getModel(), section.getYear());
    }

    /** Holds the dropped make and model as names; the service resolves them to codes before the drop applies. */
    public onDrop(data: IImportableVehicle): this {
        if (!data) {
            return this;
        }

        const fields = this.clearFields().fields;

        return this.setFields({
            ...fields,
            [VehicleDropzoneFields.make]: fields[VehicleDropzoneFields.make]?.setValue({ value: "", description: data.make }),
            [VehicleDropzoneFields.model]: fields[VehicleDropzoneFields.model]?.setValue({ value: "", description: data.model }),
            [VehicleDropzoneFields.year]: fields[VehicleDropzoneFields.year]?.setValue(data.year)
        });
    }
}
