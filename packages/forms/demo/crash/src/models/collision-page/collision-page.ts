import { FormModel, PageModel, SectionDefinition } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";
import { CollisionSectionModel } from "./collision-section";
import { ConditionsSectionModel } from "./conditions-section";
import { HeaderSectionModel } from "./header-section";
import { OfficerSectionModel } from "./officer-section";

export interface ICollisionPage {
}

export interface ICollisionPageModel extends ICollisionPage {
}

/** The demo crash report's collision page, once per report: the report number, when and where, the conditions, and the officer. */
export class CollisionPageModel extends PageModel implements ICollisionPageModel {
    private schema: DemoCrashFormSchema = FormModel.getSchema<DemoCrashFormSchema>(CollisionPageModel);

    public readonly headerSection: SectionDefinition<HeaderSectionModel> = this.schema.headerSection;
    public readonly collisionSection: SectionDefinition<CollisionSectionModel> = this.schema.collisionSection;
    public readonly conditionsSection: SectionDefinition<ConditionsSectionModel> = this.schema.conditionsSection;
    public readonly officerSection: SectionDefinition<OfficerSectionModel> = this.schema.officerSection;

    public getCollisionSection(): CollisionSectionModel { return this.get<CollisionSectionModel>(this.collisionSection); }
    public getConditionsSection(): ConditionsSectionModel { return this.get<ConditionsSectionModel>(this.conditionsSection); }
    public getHeaderSection(): HeaderSectionModel { return this.get<HeaderSectionModel>(this.headerSection); }
    public getOfficerSection(): OfficerSectionModel { return this.get<OfficerSectionModel>(this.officerSection); }
}
