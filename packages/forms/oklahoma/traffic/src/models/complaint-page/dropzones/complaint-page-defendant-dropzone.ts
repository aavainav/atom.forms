import { IPersonDropzone, PersonDropzone } from "@forms/core";
import { OKTrafficFormSchema } from "../../traffic-form-schema";
import { ComplaintPageModel } from "../complaint-page";
import { DefendantSectionModel } from "../defendant-section";

export interface IComplaintPageDefendantDropzone extends IPersonDropzone {
}

/** Defendant data dropped onto the complaint page; the state is left out, as it arrives as a name. */
export class ComplaintPageDefendantDropzone extends PersonDropzone implements IComplaintPageDefendantDropzone {
    constructor(page: ComplaintPageModel, schema: OKTrafficFormSchema) {
        super(
            page,
            page.get<DefendantSectionModel>(schema.defendantSection),
            page.get<DefendantSectionModel>(schema.defendantSection).getFirstName(),
            page.get<DefendantSectionModel>(schema.defendantSection).getMiddleName(),
            page.get<DefendantSectionModel>(schema.defendantSection).getLastName(),
            page.get<DefendantSectionModel>(schema.defendantSection).getAddress(),
            page.get<DefendantSectionModel>(schema.defendantSection).getCity(),
            undefined,
            page.get<DefendantSectionModel>(schema.defendantSection).getZipCode()
        );
    }
}
