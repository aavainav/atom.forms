import { ISection, FieldDefinition, FormModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCitationFormSchema } from "../demo-citation-schema";

export interface IOfficerSection extends ISection {
}

export interface IOfficerSectionModel extends IOfficerSection {
}

/** The officer issuing the citation, the same on every page. */
export class OfficerSectionModel extends SectionModel implements IOfficerSectionModel {
    private schema: DemoCitationFormSchema = FormModel.getSchema<DemoCitationFormSchema>(OfficerSectionModel);

    public readonly officerName: FieldDefinition<StringFieldModel> = this.schema.officerFields.officerName;
    public readonly badgeNumber: FieldDefinition<StringFieldModel> = this.schema.officerFields.officerBadgeNumber;

    public getBadgeNumber(): StringFieldModel { return this.get<StringFieldModel>(this.badgeNumber); }
    public getOfficerName(): StringFieldModel { return this.get<StringFieldModel>(this.officerName); }
}
