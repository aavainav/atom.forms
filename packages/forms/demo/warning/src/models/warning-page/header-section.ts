import { ISection, FieldDefinition, SectionModel, StringFieldModel } from "@forms/core";
import { DemoWarningFormSchema } from "../demo-warning-schema";

export interface IHeaderSection extends ISection {
}

export interface IHeaderSectionModel extends IHeaderSection {
}

/** The top of the warning: the number the host deals it. */
export class HeaderSectionModel extends SectionModel implements IHeaderSectionModel {
    private schema: DemoWarningFormSchema = this.getSchema<DemoWarningFormSchema>();

    public readonly warningNumber: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerWarningNumber;

    public getWarningNumber(): StringFieldModel { return this.get<StringFieldModel>(this.warningNumber); }
}
