import { IImportableVehicle, IVehicleDropzone, VehicleDropzone, VehicleDropzoneFields } from "@forms/core";
import { S438FormSchema } from "../../s438-form-schema";
import { TrialPageModel } from "../trial-page";
import { TrialVehicleSectionModel } from "../vehicle-section";

export interface ITrialPageVehicleDropzone extends IVehicleDropzone {
}

/** Represents the dropzone for importing vehicle data onto the s438 form's trial page. The citation has no model box, so there is no model to map. */
export class TrialPageVehicleDropzone extends VehicleDropzone implements ITrialPageVehicleDropzone {
    constructor(page: TrialPageModel, schema: S438FormSchema) {
        const section = page.get<TrialVehicleSectionModel>(schema.trialVehicleSection);

        super(
            page,
            section,
            section.getMake(),
            undefined,
            section.getYear()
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
