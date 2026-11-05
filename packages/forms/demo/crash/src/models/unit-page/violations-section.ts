import { ISection, FieldDefinition, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface IViolationsSection extends ISection {
}

export interface IViolationsSectionModel extends IViolationsSection {
}

/** One violation row, of the few charges written against the unit's driver. */
export class ViolationsSectionModel extends SectionModel implements IViolationsSectionModel {
    private schema: DemoCrashFormSchema = this.getSchema<DemoCrashFormSchema>();

    public readonly statute: FieldDefinition<StringFieldModel> = this.schema.violationsFields.statute;
    public readonly charge: FieldDefinition<StringFieldModel> = this.schema.violationsFields.charge;

    public getCharge(): StringFieldModel { return this.get<StringFieldModel>(this.charge); }
    public getStatute(): StringFieldModel { return this.get<StringFieldModel>(this.statute); }
}
