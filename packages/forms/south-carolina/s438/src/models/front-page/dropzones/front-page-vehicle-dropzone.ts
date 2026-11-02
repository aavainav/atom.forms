import { IImportableVehicle, IVehicleDropzone, VehicleDropzone, VehicleDropzoneFields } from "@forms/core";
import { S438FormSchema } from "../../s438-form-schema";
import { FrontPageModel } from "../front-page";
import { VehicleSectionModel } from "../vehicle-section";

export interface IFrontPageVehicleDropzone extends IVehicleDropzone {
}

/** Represents the dropzone for importing vehicle data onto the s438 form's front page. The citation has no model box, so there is no model to map. */
export class FrontPageVehicleDropzone extends VehicleDropzone implements IFrontPageVehicleDropzone {
    constructor(page: FrontPageModel, schema: S438FormSchema) {
        super(
            page,
            page.get<VehicleSectionModel>(schema.vehicleSection),
            page.get<VehicleSectionModel>(schema.vehicleSection).getMake(),
            undefined,
            page.get<VehicleSectionModel>(schema.vehicleSection).getYear()
        );
    }

    /** Holds the dropped make as a name; the service resolves it to its code before the drop applies. */
    public onDrop(data: IImportableVehicle): this {
        if (!data) {
            return this;
        }

        const fields = this.clearFields().fields;

        return this.setFields({
            ...fields,
            [VehicleDropzoneFields.make]: fields[VehicleDropzoneFields.make]?.setValue({ value: "", description: data.make }),
            [VehicleDropzoneFields.year]: fields[VehicleDropzoneFields.year]?.setValue(data.year)
        });
    }
}
