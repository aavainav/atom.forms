import { IPersonDropzone, PersonDropzone } from "@forms/core";
import { TR310FormSchema } from "../../tr310-form-schema";
import { UnitPageModel } from "../unit-page";
import { OwnerSectionModel } from "../owner-section";

export interface IUnitPageOwnerDropzone extends IPersonDropzone {
}

/** Dropzone for person data onto a TR-310 unit page's registered owner; the state arrives as a code or a name, which the service looks up before the drop applies. */
export class UnitPageOwnerDropzone extends PersonDropzone implements IUnitPageOwnerDropzone {
    constructor(page: UnitPageModel, schema: TR310FormSchema) {
        const section = page.get<OwnerSectionModel>(schema.ownerSection);

        super(
            page,
            section,
            section.getFirstName(),
            section.getMiddleName(),
            section.getLastName(),
            section.getAddress(),
            section.getCity(),
            section.getState(),
            section.getZipCode()
        );
    }
}
