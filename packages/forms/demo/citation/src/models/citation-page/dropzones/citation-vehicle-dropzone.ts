import { IImportableVehicle, IVehicleDropzone, VehicleDropzone, VehicleDropzoneFields } from "@forms/core";
import { DemoCitationFormSchema } from "../../demo-citation-schema";
import { CitationPageModel } from "../citation-page";
import { VehicleSectionModel } from "../vehicle-section";

export interface ICitationVehicleDropzone extends IVehicleDropzone {
}

/** A vehicle dropped onto the citation page. Make and model are coded boxes, so the drop holds their names until the service resolves them to codes -- see `IDemoCitationService.resolveVehicleDropzone`. */
export class CitationVehicleDropzone extends VehicleDropzone implements ICitationVehicleDropzone {
    constructor(page: CitationPageModel, schema: DemoCitationFormSchema) {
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
