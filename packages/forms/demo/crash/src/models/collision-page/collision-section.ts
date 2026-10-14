import { ISection, FieldDefinition, FormModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface ICollisionSection extends ISection {
}

export interface ICollisionSectionModel extends ICollisionSection {
}

/** When and where the collision happened. */
export class CollisionSectionModel extends SectionModel implements ICollisionSectionModel {
    private schema: DemoCrashFormSchema = FormModel.getSchema<DemoCrashFormSchema>(CollisionSectionModel);

    public readonly date: FieldDefinition<StringFieldModel> = this.schema.collisionFields.collisionDate;
    public readonly time: FieldDefinition<StringFieldModel> = this.schema.collisionFields.collisionTime;
    public readonly location: FieldDefinition<StringFieldModel> = this.schema.collisionFields.collisionLocation;
    public readonly city: FieldDefinition<StringFieldModel> = this.schema.collisionFields.collisionCity;

    public getCity(): StringFieldModel { return this.get<StringFieldModel>(this.city); }
    public getDate(): StringFieldModel { return this.get<StringFieldModel>(this.date); }
    public getLocation(): StringFieldModel { return this.get<StringFieldModel>(this.location); }
    public getTime(): StringFieldModel { return this.get<StringFieldModel>(this.time); }
}
