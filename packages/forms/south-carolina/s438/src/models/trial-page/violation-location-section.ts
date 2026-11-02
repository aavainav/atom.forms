import { FieldDefinition, ISection, OptionFieldModel, SectionModel, StringFieldModel } from "@forms/core";
import { S438FormSchema } from "../s438-form-schema";

export interface ITrialViolationLocationSection extends ISection {
}

export interface ITrialViolationLocationSectionModel extends ITrialViolationLocationSection {
}

/** Represents the model for the violation location section of the s438 form's trial page. */
export class TrialViolationLocationSectionModel extends SectionModel implements ITrialViolationLocationSectionModel {
    private schema: S438FormSchema = this.getSchema<S438FormSchema>();

    public readonly location: FieldDefinition<StringFieldModel> = this.schema.trialViolationLocationFields.trialViolationLocation;
    public readonly county: FieldDefinition<OptionFieldModel> = this.schema.trialViolationLocationFields.trialViolationLocationCounty;
    public readonly latitude: FieldDefinition<StringFieldModel> = this.schema.trialViolationLocationFields.trialViolationLocationLatitude;
    public readonly longitude: FieldDefinition<StringFieldModel> = this.schema.trialViolationLocationFields.trialViolationLocationLongitude;
    public readonly city: FieldDefinition<StringFieldModel> = this.schema.trialViolationLocationFields.trialViolationLocationCity;

    public getLocation(): StringFieldModel { return this.get<StringFieldModel>(this.location); }
    public getCounty(): OptionFieldModel { return this.get<OptionFieldModel>(this.county); }
    public getLatitude(): StringFieldModel { return this.get<StringFieldModel>(this.latitude); }
    public getLongitude(): StringFieldModel { return this.get<StringFieldModel>(this.longitude); }
    public getCity(): StringFieldModel { return this.get<StringFieldModel>(this.city); }
}
