import { ISection, FieldDefinition, FormModel, HiddenFieldModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface IPersonHeaderSection extends ISection {
}

export interface IPersonHeaderSectionModel extends IPersonHeaderSection {
}

/** Which person of which unit the page records; the form numbers both, and the hidden link names the unit page. */
export class PersonHeaderSectionModel extends SectionModel implements IPersonHeaderSectionModel {
    private schema: DemoCrashFormSchema = FormModel.getSchema<DemoCrashFormSchema>(PersonHeaderSectionModel);

    public readonly personNumber: FieldDefinition<StringFieldModel> = this.schema.personHeaderFields.personHeaderPersonNumber;
    public readonly unitNumber: FieldDefinition<StringFieldModel> = this.schema.personHeaderFields.personHeaderUnitNumber;
    public readonly unitId: FieldDefinition<HiddenFieldModel> = this.schema.personHeaderFields.personHeaderUnitId;

    public getPersonNumber(): StringFieldModel { return this.get<StringFieldModel>(this.personNumber); }
    public getUnitId(): HiddenFieldModel { return this.get<HiddenFieldModel>(this.unitId); }
    public getUnitNumber(): StringFieldModel { return this.get<StringFieldModel>(this.unitNumber); }
}
