import { IPersonDropzone, PersonDropzone } from "@forms/core";
import { TR310FormSchema } from "../../tr310-form-schema";
import { PersonPageModel } from "../person-page";
import { PersonSectionModel } from "../person-section";

export interface IPersonPagePersonDropzone extends IPersonDropzone {
}

/** Dropzone for person data onto a TR-310 person page; the state arrives as a code or a name, which the service looks up before the drop applies. */
export class PersonPagePersonDropzone extends PersonDropzone implements IPersonPagePersonDropzone {
    constructor(page: PersonPageModel, schema: TR310FormSchema) {
        const section = page.get<PersonSectionModel>(schema.personSection);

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
