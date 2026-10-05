import { IViolationDropzone, ViolationDropzone } from "@forms/core";
import { S438FormSchema } from "../../s438-form-schema";
import { FrontPageModel } from "../front-page";
import { ViolationSectionModel } from "../violation-section";

export interface IFrontPageViolationDropzone extends IViolationDropzone {
}

/** A violation dropped onto the front page; the service applies the court-appearance pair. */
export class FrontPageViolationDropzone extends ViolationDropzone implements IFrontPageViolationDropzone {
    constructor(page: FrontPageModel, schema: S438FormSchema) {
        const section = page.get<ViolationSectionModel>(schema.violationSection);

        super(
            page,
            section,
            undefined,
            section.getDescription(),
            section.getSectionNumber(),
            undefined,
            section.getScPoints(),
        );
    }
}
