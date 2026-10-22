import { PageModel, SectionDefinition } from "@forms/core";
import { DemoCitationFormSchema } from "../demo-citation-schema";
import { ChargeSectionModel } from "./charge-section";
import { CitationChargeDropzone } from "./dropzones/citation-charge-dropzone";
import { CitationVehicleDropzone } from "./dropzones/citation-vehicle-dropzone";
import { CitationViolatorDropzone } from "./dropzones/citation-violator-dropzone";
import { HeaderSectionModel } from "./header-section";
import { OfficerSectionModel } from "./officer-section";
import { VehicleSectionModel } from "./vehicle-section";
import { ViolatorSectionModel } from "./violator-section";

export interface ICitationPage {
}

export interface ICitationPageModel extends ICitationPage {
}

/** One page of the demo citation, a page per violation: the charge differs page to page, everything else is shared. */
export class CitationPageModel extends PageModel implements ICitationPageModel {
    private schema: DemoCitationFormSchema = this.getSchema<DemoCitationFormSchema>();

    public readonly headerSection: SectionDefinition<HeaderSectionModel> = this.schema.headerSection;
    public readonly violatorSection: SectionDefinition<ViolatorSectionModel> = this.schema.violatorSection;
    public readonly vehicleSection: SectionDefinition<VehicleSectionModel> = this.schema.vehicleSection;
    public readonly chargeSection: SectionDefinition<ChargeSectionModel> = this.schema.chargeSection;
    public readonly officerSection: SectionDefinition<OfficerSectionModel> = this.schema.officerSection;

    /** Initializes the page and registers its violator, vehicle and charge dropzones. */
    public async initialize(): Promise<this> {
        let page = await super.initialize();

        page = page.setDropzone(new CitationViolatorDropzone(page, this.schema));
        page = page.setDropzone(new CitationVehicleDropzone(page, this.schema));
        page = page.setDropzone(new CitationChargeDropzone(page, this.schema));

        return page;
    }

    public getChargeSection(): ChargeSectionModel { return this.get<ChargeSectionModel>(this.chargeSection); }
    public getHeaderSection(): HeaderSectionModel { return this.get<HeaderSectionModel>(this.headerSection); }

    /** The charge's statute and description, for the wizard's list of violations; whichever is filled, or nothing. */
    public getSummary(): string | undefined {
        const charge = this.getChargeSection();
        return [charge.getStatute().getValue(), charge.getDescription().getValue()].filter(Boolean).join(" - ") || undefined;
    }

    public getOfficerSection(): OfficerSectionModel { return this.get<OfficerSectionModel>(this.officerSection); }
    public getVehicleSection(): VehicleSectionModel { return this.get<VehicleSectionModel>(this.vehicleSection); }
    public getViolatorSection(): ViolatorSectionModel { return this.get<ViolatorSectionModel>(this.violatorSection); }
}
