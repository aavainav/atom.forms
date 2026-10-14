import { FormModel, PageModel, SectionCollection, SectionCollectionDefinition, SectionDefinition } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";
import { PersonPagePersonDropzone } from "./dropzones/person-page-person-dropzone";
import { PassengersSectionModel } from "./passengers-section";
import { PersonHeaderSectionModel } from "./person-header-section";
import { PersonSectionModel } from "./person-section";

export interface IPersonPage {
}

export interface IPersonPageModel extends IPersonPage {
}

/** One person page, paired with the unit page it links to: the driver or person, and the passengers riding with them. */
export class PersonPageModel extends PageModel implements IPersonPageModel {
    private schema: DemoCrashFormSchema = FormModel.getSchema<DemoCrashFormSchema>(PersonPageModel);

    public readonly personHeaderSection: SectionDefinition<PersonHeaderSectionModel> = this.schema.personHeaderSection;
    public readonly personSection: SectionDefinition<PersonSectionModel> = this.schema.personSection;
    public readonly passengersSection: SectionCollectionDefinition<PassengersSectionModel> = this.schema.passengersSection;

    /** Initializes the page and registers its person dropzone. */
    public async initialize(): Promise<this> {
        const page = await super.initialize();

        return page.setDropzone(new PersonPagePersonDropzone(page, this.schema));
    }

    public getPassengersSection(): SectionCollection<PassengersSectionModel> { return this.get<SectionCollection<PassengersSectionModel>>(this.passengersSection); }
    public getPersonHeaderSection(): PersonHeaderSectionModel { return this.get<PersonHeaderSectionModel>(this.personHeaderSection); }
    public getPersonSection(): PersonSectionModel { return this.get<PersonSectionModel>(this.personSection); }
}
