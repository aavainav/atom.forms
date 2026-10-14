import { ISection, FieldDefinition, FormModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface IOfficerSection extends ISection {
}

export interface IOfficerSectionModel extends IOfficerSection {
}

/** The officer investigating the collision. */
export class OfficerSectionModel extends SectionModel implements IOfficerSectionModel {
    private schema: DemoCrashFormSchema = FormModel.getSchema<DemoCrashFormSchema>(OfficerSectionModel);

    public readonly officerName: FieldDefinition<StringFieldModel> = this.schema.officerFields.officerName;
    public readonly badgeNumber: FieldDefinition<StringFieldModel> = this.schema.officerFields.officerBadgeNumber;

    public getBadgeNumber(): StringFieldModel { return this.get<StringFieldModel>(this.badgeNumber); }
    public getOfficerName(): StringFieldModel { return this.get<StringFieldModel>(this.officerName); }
}
