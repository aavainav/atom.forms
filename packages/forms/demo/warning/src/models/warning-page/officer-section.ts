import { ISection, FieldDefinition, SectionModel, StringFieldModel } from "@forms/core";
import { DemoWarningFormSchema } from "../demo-warning-schema";

export interface IOfficerSection extends ISection {
}

export interface IOfficerSectionModel extends IOfficerSection {
}

/** The officer issuing the warning, and when it was issued. */
export class OfficerSectionModel extends SectionModel implements IOfficerSectionModel {
    private schema: DemoWarningFormSchema = this.getSchema<DemoWarningFormSchema>();

    public readonly officerName: FieldDefinition<StringFieldModel> = this.schema.officerFields.officerName;
    public readonly badgeNumber: FieldDefinition<StringFieldModel> = this.schema.officerFields.officerBadgeNumber;
    public readonly issuedDate: FieldDefinition<StringFieldModel> = this.schema.officerFields.officerIssuedDate;
    public readonly issuedTime: FieldDefinition<StringFieldModel> = this.schema.officerFields.officerIssuedTime;

    public getBadgeNumber(): StringFieldModel { return this.get<StringFieldModel>(this.badgeNumber); }
    public getIssuedDate(): StringFieldModel { return this.get<StringFieldModel>(this.issuedDate); }
    public getIssuedTime(): StringFieldModel { return this.get<StringFieldModel>(this.issuedTime); }
    public getOfficerName(): StringFieldModel { return this.get<StringFieldModel>(this.officerName); }
}
