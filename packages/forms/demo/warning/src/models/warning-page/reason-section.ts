import { ISection, BooleanFieldModel, FieldDefinition, SectionModel, StringFieldModel } from "@forms/core";
import { DemoWarningFormSchema } from "../demo-warning-schema";

export interface IReasonSection extends ISection {
}

export interface IReasonSectionModel extends IReasonSection {
}

/** Why the person was stopped: any of the listed reasons, or another the officer writes in. */
export class ReasonSectionModel extends SectionModel implements IReasonSectionModel {
    private schema: DemoWarningFormSchema = this.getSchema<DemoWarningFormSchema>();

    public readonly speeding: FieldDefinition<BooleanFieldModel> = this.schema.reasonFields.reasonSpeeding;
    public readonly laneUse: FieldDefinition<BooleanFieldModel> = this.schema.reasonFields.reasonLaneUse;
    public readonly equipment: FieldDefinition<BooleanFieldModel> = this.schema.reasonFields.reasonEquipment;
    public readonly seatBelt: FieldDefinition<BooleanFieldModel> = this.schema.reasonFields.reasonSeatBelt;
    public readonly other: FieldDefinition<BooleanFieldModel> = this.schema.reasonFields.reasonOther;
    public readonly otherSpecify: FieldDefinition<StringFieldModel> = this.schema.reasonFields.reasonOtherSpecify;

    public getEquipment(): BooleanFieldModel { return this.get<BooleanFieldModel>(this.equipment); }
    public getLaneUse(): BooleanFieldModel { return this.get<BooleanFieldModel>(this.laneUse); }
    public getOther(): BooleanFieldModel { return this.get<BooleanFieldModel>(this.other); }
    public getOtherSpecify(): StringFieldModel { return this.get<StringFieldModel>(this.otherSpecify); }
    public getSeatBelt(): BooleanFieldModel { return this.get<BooleanFieldModel>(this.seatBelt); }
    public getSpeeding(): BooleanFieldModel { return this.get<BooleanFieldModel>(this.speeding); }
}
