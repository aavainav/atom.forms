import { IViolationDropzone, ViolationDropzone } from "@forms/core";
import { DemoCitationFormSchema } from "../../demo-citation-schema";
import { CitationPageModel } from "../citation-page";
import { ChargeSectionModel } from "../charge-section";

export interface ICitationChargeDropzone extends IViolationDropzone {
}

/** A violation dropped onto the citation page fills in its charge: the statute, the description and the fine. */
export class CitationChargeDropzone extends ViolationDropzone implements ICitationChargeDropzone {
    constructor(page: CitationPageModel, schema: DemoCitationFormSchema) {
        const section = page.get<ChargeSectionModel>(schema.chargeSection);

        super(page, section, undefined, section.getDescription(), section.getStatute(), section.getFine());
    }
}
