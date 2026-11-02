import { IPersonDropzone, PersonDropzone } from "@forms/core";
import { DemoCrashFormSchema } from "../../demo-crash-schema";
import { PersonPageModel } from "../person-page";
import { PersonSectionModel } from "../person-section";

export interface IPersonPagePersonDropzone extends IPersonDropzone {
}

/** A person dropped onto the person page fills in who they are; the state arrives as a code or a name, which the service looks up before the drop applies. */
export class PersonPagePersonDropzone extends PersonDropzone implements IPersonPagePersonDropzone {
    constructor(page: PersonPageModel, schema: DemoCrashFormSchema) {
        const section = page.get<PersonSectionModel>(schema.personSection);

        super(page, section, section.getFirstName(), undefined, section.getLastName(), section.getAddress(), section.getCity(), section.getState(), section.getZipCode());
    }
}
