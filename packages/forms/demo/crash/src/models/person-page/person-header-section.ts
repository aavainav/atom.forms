import { ISection, FieldDefinition, HiddenFieldModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface IPersonHeaderSection extends ISection {
}

export interface IPersonHeaderSectionModel extends IPersonHeaderSection {
}

/** Which person of which unit the page records; the form numbers both, the hidden id names the person for good, and the hidden link names the unit page. */
export class PersonHeaderSectionModel extends SectionModel implements IPersonHeaderSectionModel {
    private schema: DemoCrashFormSchema = this.getSchema<DemoCrashFormSchema>();

    public readonly personNumber: FieldDefinition<StringFieldModel> = this.schema.personHeaderFields.personHeaderPersonNumber;
    public readonly unitNumber: FieldDefinition<StringFieldModel> = this.schema.personHeaderFields.personHeaderUnitNumber;
    public readonly personId: FieldDefinition<HiddenFieldModel> = this.schema.personHeaderFields.personHeaderPersonId;
    public readonly unitId: FieldDefinition<HiddenFieldModel> = this.schema.personHeaderFields.personHeaderUnitId;

    public getPersonId(): HiddenFieldModel { return this.get<HiddenFieldModel>(this.personId); }
    public getPersonNumber(): StringFieldModel { return this.get<StringFieldModel>(this.personNumber); }
    public getUnitId(): HiddenFieldModel { return this.get<HiddenFieldModel>(this.unitId); }
    public getUnitNumber(): StringFieldModel { return this.get<StringFieldModel>(this.unitNumber); }
}
