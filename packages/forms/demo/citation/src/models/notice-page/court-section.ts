import { ISection, FieldDefinition, FormModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCitationFormSchema } from "../demo-citation-schema";

export interface ICourtSection extends ISection {
}

export interface ICourtSectionModel extends ICourtSection {
}

/** The court the violator answers to, and when. */
export class CourtSectionModel extends SectionModel implements ICourtSectionModel {
    private schema: DemoCitationFormSchema = FormModel.getSchema<DemoCitationFormSchema>(CourtSectionModel);

    public readonly courtName: FieldDefinition<StringFieldModel> = this.schema.courtFields.courtName;
    public readonly courtDate: FieldDefinition<StringFieldModel> = this.schema.courtFields.courtDate;
    public readonly courtTime: FieldDefinition<StringFieldModel> = this.schema.courtFields.courtTime;

    public getCourtDate(): StringFieldModel { return this.get<StringFieldModel>(this.courtDate); }
    public getCourtName(): StringFieldModel { return this.get<StringFieldModel>(this.courtName); }
    public getCourtTime(): StringFieldModel { return this.get<StringFieldModel>(this.courtTime); }
}
