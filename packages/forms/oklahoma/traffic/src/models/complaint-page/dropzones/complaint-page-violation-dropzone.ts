import { IViolationDropzone, ViolationDropzone } from "@forms/core";
import { OKTrafficFormSchema } from "../../traffic-form-schema";
import { ComplaintPageModel } from "../complaint-page";
import { ViolationSectionModel } from "../violation-section";

export interface IComplaintPageViolationDropzone extends IViolationDropzone {
}

/** A violation dropped onto the complaint page: code to the municipal box, statute to the offense box. */
export class ComplaintPageViolationDropzone extends ViolationDropzone implements IComplaintPageViolationDropzone {
    constructor(page: ComplaintPageModel, schema: OKTrafficFormSchema) {
        const section = page.get<ViolationSectionModel>(schema.violationSection);

        super(
            page,
            section,
            section.getMunicipalCode(),
            undefined,
            section.getOffenseCode(),
        );
    }
}
