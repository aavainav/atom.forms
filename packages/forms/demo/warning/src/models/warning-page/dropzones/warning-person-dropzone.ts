import { IPersonDropzone, PersonDropzone } from "@forms/core";
import { DemoWarningFormSchema } from "../../demo-warning-schema";
import { PersonSectionModel } from "../person-section";
import { WarningPageModel } from "../warning-page";

export interface IWarningPersonDropzone extends IPersonDropzone {
}

/** A person dropped onto the warning page fills in the person; the state arrives as a code or a name, which the service looks up before the drop applies. */
export class WarningPersonDropzone extends PersonDropzone implements IWarningPersonDropzone {
    constructor(page: WarningPageModel, schema: DemoWarningFormSchema) {
        const section = page.get<PersonSectionModel>(schema.personSection);

        super(page, section, section.getFirstName(), undefined, section.getLastName(), section.getAddress(), section.getCity(), section.getState(), section.getZipCode());
    }
}
