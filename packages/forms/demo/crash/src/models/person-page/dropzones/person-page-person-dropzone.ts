import { IPersonDropzone, PersonDropzone } from "@forms/core";
import { DemoCrashFormSchema } from "../../demo-crash-schema";
import { PersonPageModel } from "../person-page";
import { PersonSectionModel } from "../person-section";

export interface IPersonPagePersonDropzone extends IPersonDropzone {
}

/** A person dropped onto the person page fills in who they are; the state is left out, as it arrives as a name, not a code. */
export class PersonPagePersonDropzone extends PersonDropzone implements IPersonPagePersonDropzone {
    constructor(page: PersonPageModel, schema: DemoCrashFormSchema) {
        const section = page.get<PersonSectionModel>(schema.personSection);

        super(page, section, section.getFirstName(), undefined, section.getLastName(), section.getAddress(), section.getCity(), undefined, section.getZipCode());
    }
}
