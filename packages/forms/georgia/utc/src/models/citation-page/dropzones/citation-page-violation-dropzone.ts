import { IViolationDropzone, ViolationDropzone } from "@forms/core";
import { GAUTCFormSchema } from "../../utc-form-schema";
import { CitationPageModel } from "../citation-page";
import { OffenseSectionModel } from "../offense-section";

export interface ICitationPageViolationDropzone extends IViolationDropzone {
}

/** A violation dropped onto the offense section; the service writes the state law/ordinance pair. */
export class CitationPageViolationDropzone extends ViolationDropzone implements ICitationPageViolationDropzone {
    constructor(page: CitationPageModel, schema: GAUTCFormSchema) {
        const section = page.get<OffenseSectionModel>(schema.offenseSection);

        super(
            page,
            section,
            undefined,
            section.getDescription(),
            section.getCodeSection(),
        );
    }
}
