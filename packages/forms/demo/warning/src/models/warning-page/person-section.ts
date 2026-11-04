import { ISection, FieldDefinition, OptionFieldModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoWarningFormSchema } from "../demo-warning-schema";

export interface IPersonSection extends ISection {
}

export interface IPersonSectionModel extends IPersonSection {
}

/** The person warned. */
export class PersonSectionModel extends SectionModel implements IPersonSectionModel {
    private schema: DemoWarningFormSchema = this.getSchema<DemoWarningFormSchema>();

    public readonly firstName: FieldDefinition<StringFieldModel> = this.schema.personFields.personFirstName;
    public readonly lastName: FieldDefinition<StringFieldModel> = this.schema.personFields.personLastName;
    public readonly dateOfBirth: FieldDefinition<StringFieldModel> = this.schema.personFields.personDateOfBirth;
    public readonly sex: FieldDefinition<OptionFieldModel> = this.schema.personFields.personSex;
    public readonly address: FieldDefinition<StringFieldModel> = this.schema.personFields.personAddress;
    public readonly city: FieldDefinition<StringFieldModel> = this.schema.personFields.personCity;
    public readonly state: FieldDefinition<OptionFieldModel> = this.schema.personFields.personState;
    public readonly zipCode: FieldDefinition<StringFieldModel> = this.schema.personFields.personZipCode;

    public getAddress(): StringFieldModel { return this.get<StringFieldModel>(this.address); }
    public getCity(): StringFieldModel { return this.get<StringFieldModel>(this.city); }
    public getDateOfBirth(): StringFieldModel { return this.get<StringFieldModel>(this.dateOfBirth); }
    public getFirstName(): StringFieldModel { return this.get<StringFieldModel>(this.firstName); }
    public getLastName(): StringFieldModel { return this.get<StringFieldModel>(this.lastName); }
    public getSex(): OptionFieldModel { return this.get<OptionFieldModel>(this.sex); }
    public getState(): OptionFieldModel { return this.get<OptionFieldModel>(this.state); }
    public getZipCode(): StringFieldModel { return this.get<StringFieldModel>(this.zipCode); }
}
