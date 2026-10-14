import { IPersonDropzone, PersonDropzone } from "@forms/core";
import { DemoCitationFormSchema } from "../../demo-citation-schema";
import { CitationPageModel } from "../citation-page";
import { ViolatorSectionModel } from "../violator-section";

export interface ICitationViolatorDropzone extends IPersonDropzone {
}

/** A person dropped onto the citation page fills in the violator; the state is left out, as it arrives as a name, not a code. */
export class CitationViolatorDropzone extends PersonDropzone implements ICitationViolatorDropzone {
    constructor(page: CitationPageModel, schema: DemoCitationFormSchema) {
        const section = page.get<ViolatorSectionModel>(schema.violatorSection);

        super(page, section, section.getFirstName(), undefined, section.getLastName(), section.getAddress(), section.getCity(), undefined, section.getZipCode());
    }
}
