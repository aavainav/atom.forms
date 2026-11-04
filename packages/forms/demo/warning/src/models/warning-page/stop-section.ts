import { ISection, FieldDefinition, SectionModel, StringFieldModel } from "@forms/core";
import { DemoWarningFormSchema } from "../demo-warning-schema";

export interface IStopSection extends ISection {
}

export interface IStopSectionModel extends IStopSection {
}

/** When and where the person was stopped. */
export class StopSectionModel extends SectionModel implements IStopSectionModel {
    private schema: DemoWarningFormSchema = this.getSchema<DemoWarningFormSchema>();

    public readonly date: FieldDefinition<StringFieldModel> = this.schema.stopFields.stopDate;
    public readonly time: FieldDefinition<StringFieldModel> = this.schema.stopFields.stopTime;
    public readonly location: FieldDefinition<StringFieldModel> = this.schema.stopFields.stopLocation;

    public getDate(): StringFieldModel { return this.get<StringFieldModel>(this.date); }
    public getLocation(): StringFieldModel { return this.get<StringFieldModel>(this.location); }
    public getTime(): StringFieldModel { return this.get<StringFieldModel>(this.time); }
}
