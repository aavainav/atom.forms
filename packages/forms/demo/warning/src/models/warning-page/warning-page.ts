import { PageModel, SectionDefinition } from "@forms/core";
import { DemoWarningFormSchema } from "../demo-warning-schema";
import { WarningPersonDropzone } from "./dropzones/warning-person-dropzone";
import { WarningVehicleDropzone } from "./dropzones/warning-vehicle-dropzone";
import { HeaderSectionModel } from "./header-section";
import { OfficerSectionModel } from "./officer-section";
import { PersonSectionModel } from "./person-section";
import { ReasonSectionModel } from "./reason-section";
import { StopSectionModel } from "./stop-section";
import { VehicleSectionModel } from "./vehicle-section";

export interface IWarningPage {
}

export interface IWarningPageModel extends IWarningPage {
}

/** The demo warning's one page. */
export class WarningPageModel extends PageModel implements IWarningPageModel {
    private schema: DemoWarningFormSchema = this.getSchema<DemoWarningFormSchema>();

    public readonly headerSection: SectionDefinition<HeaderSectionModel> = this.schema.headerSection;
    public readonly personSection: SectionDefinition<PersonSectionModel> = this.schema.personSection;
    public readonly vehicleSection: SectionDefinition<VehicleSectionModel> = this.schema.vehicleSection;
    public readonly stopSection: SectionDefinition<StopSectionModel> = this.schema.stopSection;
    public readonly reasonSection: SectionDefinition<ReasonSectionModel> = this.schema.reasonSection;
    public readonly officerSection: SectionDefinition<OfficerSectionModel> = this.schema.officerSection;

    /** Initializes the page and registers its person and vehicle dropzones. */
    public async initialize(): Promise<this> {
        let page = await super.initialize();

        page = page.setDropzone(new WarningPersonDropzone(page, this.schema));
        page = page.setDropzone(new WarningVehicleDropzone(page, this.schema));

        return page;
    }

    public getHeaderSection(): HeaderSectionModel { return this.get<HeaderSectionModel>(this.headerSection); }
    public getOfficerSection(): OfficerSectionModel { return this.get<OfficerSectionModel>(this.officerSection); }
    public getPersonSection(): PersonSectionModel { return this.get<PersonSectionModel>(this.personSection); }
    public getReasonSection(): ReasonSectionModel { return this.get<ReasonSectionModel>(this.reasonSection); }
    public getStopSection(): StopSectionModel { return this.get<StopSectionModel>(this.stopSection); }
    public getVehicleSection(): VehicleSectionModel { return this.get<VehicleSectionModel>(this.vehicleSection); }
}
