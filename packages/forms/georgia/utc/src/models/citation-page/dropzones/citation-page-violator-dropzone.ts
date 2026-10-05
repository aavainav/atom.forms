import { IPersonDropzone, PersonDropzone } from "@forms/core";
import { GAUTCFormSchema } from "../../utc-form-schema";
import { CitationPageModel } from "../citation-page";
import { ViolatorSectionModel } from "../violator-section";

export interface ICitationPageViolatorDropzone extends IPersonDropzone {
}

/** Violator data dropped onto the citation page; the state is left out, as it arrives as a name. */
export class CitationPageViolatorDropzone extends PersonDropzone implements ICitationPageViolatorDropzone {
    constructor(page: CitationPageModel, schema: GAUTCFormSchema) {
        super(
            page,
            page.get<ViolatorSectionModel>(schema.violatorSection),
            page.get<ViolatorSectionModel>(schema.violatorSection).getFirstName(),
            page.get<ViolatorSectionModel>(schema.violatorSection).getMiddleName(),
            page.get<ViolatorSectionModel>(schema.violatorSection).getLastName(),
            page.get<ViolatorSectionModel>(schema.violatorSection).getAddress(),
            page.get<ViolatorSectionModel>(schema.violatorSection).getCity(),
            undefined,
            page.get<ViolatorSectionModel>(schema.violatorSection).getZipCode()
        );
    }
}
