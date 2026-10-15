import { ISection, FieldDefinition, HiddenFieldModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface IUnitHeaderSection extends ISection {
}

export interface IUnitHeaderSectionModel extends IUnitHeaderSection {
}

/** Which unit the page records; the form numbers it, and the hidden id is what its person links to. */
export class UnitHeaderSectionModel extends SectionModel implements IUnitHeaderSectionModel {
    private schema: DemoCrashFormSchema = this.getSchema<DemoCrashFormSchema>();

    public readonly unitNumber: FieldDefinition<StringFieldModel> = this.schema.unitHeaderFields.unitHeaderUnitNumber;
    public readonly unitId: FieldDefinition<HiddenFieldModel> = this.schema.unitHeaderFields.unitHeaderUnitId;

    public getUnitId(): HiddenFieldModel { return this.get<HiddenFieldModel>(this.unitId); }
    public getUnitNumber(): StringFieldModel { return this.get<StringFieldModel>(this.unitNumber); }
}
