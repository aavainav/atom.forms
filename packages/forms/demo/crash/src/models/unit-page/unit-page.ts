import { PageModel, SectionCollection, SectionCollectionDefinition, SectionDefinition } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";
import { UnitPageVehicleDropzone } from "./dropzones/unit-page-vehicle-dropzone";
import { UnitHeaderSectionModel } from "./unit-header-section";
import { VehicleSectionModel } from "./vehicle-section";
import { ViolationsSectionModel } from "./violations-section";

export interface IUnitPage {
}

export interface IUnitPageModel extends IUnitPage {
}

/** One unit page, paired with the person page that links to it: the vehicle involved, and the charges against its driver. */
export class UnitPageModel extends PageModel implements IUnitPageModel {
    private schema: DemoCrashFormSchema = this.getSchema<DemoCrashFormSchema>();

    public readonly unitHeaderSection: SectionDefinition<UnitHeaderSectionModel> = this.schema.unitHeaderSection;
    public readonly vehicleSection: SectionDefinition<VehicleSectionModel> = this.schema.vehicleSection;
    public readonly violationsSection: SectionCollectionDefinition<ViolationsSectionModel> = this.schema.violationsSection;

    /** Initializes the page, registers its vehicle dropzone, and stamps the page's own id, which its person links to. */
    public async initialize(): Promise<this> {
        const initialized = await super.initialize();
        const page = initialized.setDropzone(new UnitPageVehicleDropzone(initialized, this.schema));
        const header = page.getUnitHeaderSection();

        return page.set(page.unitHeaderSection, header.set(header.unitId, header.getUnitId().setValue(crypto.randomUUID())));
    }

    public getUnitHeaderSection(): UnitHeaderSectionModel { return this.get<UnitHeaderSectionModel>(this.unitHeaderSection); }
    public getVehicleSection(): VehicleSectionModel { return this.get<VehicleSectionModel>(this.vehicleSection); }
    public getViolationsSection(): SectionCollection<ViolationsSectionModel> { return this.get<SectionCollection<ViolationsSectionModel>>(this.violationsSection); }
}
