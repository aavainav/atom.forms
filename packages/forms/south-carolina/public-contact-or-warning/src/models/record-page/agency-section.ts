import { ISection, FieldDefinition, HiddenFieldModel, OptionFieldModel, SectionModel, StringFieldModel } from "@forms/core";
import { PublicContactOrWarningFormSchema } from "../public-contact-or-warning-form-schema";

export interface IAgencySection extends ISection {
}

export interface IAgencySectionModel extends IAgencySection {
}

/** Represents the model for the agency section of the public contact/warning record. */
export class AgencySectionModel extends SectionModel implements IAgencySectionModel {
    private schema: PublicContactOrWarningFormSchema = this.getSchema<PublicContactOrWarningFormSchema>();

    public readonly agencyName: FieldDefinition<StringFieldModel> = this.schema.agencyFields.agencyName;
    public readonly city: FieldDefinition<StringFieldModel> = this.schema.agencyFields.agencyCity;
    public readonly county: FieldDefinition<OptionFieldModel> = this.schema.agencyFields.agencyCounty;
    public readonly warningNumber: FieldDefinition<HiddenFieldModel> = this.schema.agencyFields.agencyWarningNumber;

    public getAgencyName(): StringFieldModel { return this.get<StringFieldModel>(this.agencyName); }
    public getCity(): StringFieldModel { return this.get<StringFieldModel>(this.city); }
    public getCounty(): OptionFieldModel { return this.get<OptionFieldModel>(this.county); }
    public getWarningNumber(): HiddenFieldModel { return this.get<HiddenFieldModel>(this.warningNumber); }
}
