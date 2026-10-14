import { ISection, FieldDefinition, FormModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCitationFormSchema } from "../demo-citation-schema";

export interface IHeaderSection extends ISection {
}

export interface IHeaderSectionModel extends IHeaderSection {
}

/** The citation's number, one for every violation on it. */
export class HeaderSectionModel extends SectionModel implements IHeaderSectionModel {
    private schema: DemoCitationFormSchema = FormModel.getSchema<DemoCitationFormSchema>(HeaderSectionModel);

    public readonly citationNumber: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerCitationNumber;

    public getCitationNumber(): StringFieldModel { return this.get<StringFieldModel>(this.citationNumber); }
}
