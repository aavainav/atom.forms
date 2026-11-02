import { PageModel, SectionCollection, SectionCollectionDefinition, SectionDefinition } from "@forms/core";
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
    private schema: DemoCrashFormSchema = this.getSchema<DemoCrashFormSchema>();

    public readonly personHeaderSection: SectionDefinition<PersonHeaderSectionModel> = this.schema.personHeaderSection;
    public readonly personSection: SectionDefinition<PersonSectionModel> = this.schema.personSection;
    public readonly passengersSection: SectionCollectionDefinition<PassengersSectionModel> = this.schema.passengersSection;

    /** Initializes the page, registers its person dropzone, and stamps the person's own id, which a citation written for them names. */
    public async initialize(): Promise<this> {
        const initialized = await super.initialize();
        const page = initialized.setDropzone(new PersonPagePersonDropzone(initialized, this.schema));
        const header = page.getPersonHeaderSection();

        return page.set(page.personHeaderSection, header.set(header.personId, header.getPersonId().setValue(crypto.randomUUID())));
    }

    public getPassengersSection(): SectionCollection<PassengersSectionModel> { return this.get<SectionCollection<PassengersSectionModel>>(this.passengersSection); }
    public getPersonHeaderSection(): PersonHeaderSectionModel { return this.get<PersonHeaderSectionModel>(this.personHeaderSection); }
    public getPersonSection(): PersonSectionModel { return this.get<PersonSectionModel>(this.personSection); }
}
