import { ISection, FieldDefinition, FormModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface IHeaderSection extends ISection {
}

export interface IHeaderSectionModel extends IHeaderSection {
}

/** The report number the state assigns. */
export class HeaderSectionModel extends SectionModel implements IHeaderSectionModel {
    private schema: DemoCrashFormSchema = FormModel.getSchema<DemoCrashFormSchema>(HeaderSectionModel);

    public readonly reportNumber: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerReportNumber;

    public getReportNumber(): StringFieldModel { return this.get<StringFieldModel>(this.reportNumber); }
}
