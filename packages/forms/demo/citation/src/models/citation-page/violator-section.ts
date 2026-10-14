import { ISection, FieldDefinition, FormModel, OptionFieldModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCitationFormSchema } from "../demo-citation-schema";

export interface IViolatorSection extends ISection {
}

export interface IViolatorSectionModel extends IViolatorSection {
}

/** The person cited, the same on every page. */
export class ViolatorSectionModel extends SectionModel implements IViolatorSectionModel {
    private schema: DemoCitationFormSchema = FormModel.getSchema<DemoCitationFormSchema>(ViolatorSectionModel);

    public readonly firstName: FieldDefinition<StringFieldModel> = this.schema.violatorFields.violatorFirstName;
    public readonly lastName: FieldDefinition<StringFieldModel> = this.schema.violatorFields.violatorLastName;
    public readonly dateOfBirth: FieldDefinition<StringFieldModel> = this.schema.violatorFields.violatorDateOfBirth;
    public readonly sex: FieldDefinition<OptionFieldModel> = this.schema.violatorFields.violatorSex;
    public readonly address: FieldDefinition<StringFieldModel> = this.schema.violatorFields.violatorAddress;
    public readonly city: FieldDefinition<StringFieldModel> = this.schema.violatorFields.violatorCity;
    public readonly state: FieldDefinition<OptionFieldModel> = this.schema.violatorFields.violatorState;
    public readonly zipCode: FieldDefinition<StringFieldModel> = this.schema.violatorFields.violatorZipCode;

    public getAddress(): StringFieldModel { return this.get<StringFieldModel>(this.address); }
    public getCity(): StringFieldModel { return this.get<StringFieldModel>(this.city); }
    public getDateOfBirth(): StringFieldModel { return this.get<StringFieldModel>(this.dateOfBirth); }
    public getFirstName(): StringFieldModel { return this.get<StringFieldModel>(this.firstName); }
    public getLastName(): StringFieldModel { return this.get<StringFieldModel>(this.lastName); }
    public getSex(): OptionFieldModel { return this.get<OptionFieldModel>(this.sex); }
    public getState(): OptionFieldModel { return this.get<OptionFieldModel>(this.state); }
    public getZipCode(): StringFieldModel { return this.get<StringFieldModel>(this.zipCode); }
}
