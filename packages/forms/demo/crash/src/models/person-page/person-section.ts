import { ISection, FieldDefinition, FormModel, OptionFieldModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface IPersonSection extends ISection {
}

export interface IPersonSectionModel extends IPersonSection {
}

/** The driver or person the page records, and how badly they were hurt. */
export class PersonSectionModel extends SectionModel implements IPersonSectionModel {
    private schema: DemoCrashFormSchema = FormModel.getSchema<DemoCrashFormSchema>(PersonSectionModel);

    public readonly firstName: FieldDefinition<StringFieldModel> = this.schema.personFields.personFirstName;
    public readonly lastName: FieldDefinition<StringFieldModel> = this.schema.personFields.personLastName;
    public readonly dateOfBirth: FieldDefinition<StringFieldModel> = this.schema.personFields.personDateOfBirth;
    public readonly address: FieldDefinition<StringFieldModel> = this.schema.personFields.personAddress;
    public readonly city: FieldDefinition<StringFieldModel> = this.schema.personFields.personCity;
    public readonly state: FieldDefinition<OptionFieldModel> = this.schema.personFields.personState;
    public readonly zipCode: FieldDefinition<StringFieldModel> = this.schema.personFields.personZipCode;
    public readonly injuryStatus: FieldDefinition<OptionFieldModel> = this.schema.personFields.personInjuryStatus;

    public getAddress(): StringFieldModel { return this.get<StringFieldModel>(this.address); }
    public getCity(): StringFieldModel { return this.get<StringFieldModel>(this.city); }
    public getDateOfBirth(): StringFieldModel { return this.get<StringFieldModel>(this.dateOfBirth); }
    public getFirstName(): StringFieldModel { return this.get<StringFieldModel>(this.firstName); }
    public getInjuryStatus(): OptionFieldModel { return this.get<OptionFieldModel>(this.injuryStatus); }
    public getLastName(): StringFieldModel { return this.get<StringFieldModel>(this.lastName); }
    public getState(): OptionFieldModel { return this.get<OptionFieldModel>(this.state); }
    public getZipCode(): StringFieldModel { return this.get<StringFieldModel>(this.zipCode); }
}
