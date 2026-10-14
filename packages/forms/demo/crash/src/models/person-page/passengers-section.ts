import { ISection, FieldDefinition, FormModel, OptionFieldModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface IPassengersSection extends ISection {
}

export interface IPassengersSectionModel extends IPassengersSection {
}

/** One passenger row, of the few riding with the person on the page; the form numbers each filled row. */
export class PassengersSectionModel extends SectionModel implements IPassengersSectionModel {
    private schema: DemoCrashFormSchema = FormModel.getSchema<DemoCrashFormSchema>(PassengersSectionModel);

    public readonly personNumber: FieldDefinition<StringFieldModel> = this.schema.passengersFields.personNumber;
    public readonly unitNumber: FieldDefinition<StringFieldModel> = this.schema.passengersFields.unitNumber;
    public readonly firstName: FieldDefinition<StringFieldModel> = this.schema.passengersFields.firstName;
    public readonly lastName: FieldDefinition<StringFieldModel> = this.schema.passengersFields.lastName;
    public readonly dateOfBirth: FieldDefinition<StringFieldModel> = this.schema.passengersFields.dateOfBirth;
    public readonly seatingPosition: FieldDefinition<StringFieldModel> = this.schema.passengersFields.seatingPosition;
    public readonly injuryStatus: FieldDefinition<OptionFieldModel> = this.schema.passengersFields.injuryStatus;

    public getDateOfBirth(): StringFieldModel { return this.get<StringFieldModel>(this.dateOfBirth); }
    public getFirstName(): StringFieldModel { return this.get<StringFieldModel>(this.firstName); }
    public getInjuryStatus(): OptionFieldModel { return this.get<OptionFieldModel>(this.injuryStatus); }
    public getLastName(): StringFieldModel { return this.get<StringFieldModel>(this.lastName); }
    public getPersonNumber(): StringFieldModel { return this.get<StringFieldModel>(this.personNumber); }
    public getSeatingPosition(): StringFieldModel { return this.get<StringFieldModel>(this.seatingPosition); }
    public getUnitNumber(): StringFieldModel { return this.get<StringFieldModel>(this.unitNumber); }
}
