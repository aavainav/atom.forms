import { ISection, FieldDefinition, NumberFieldModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCitationFormSchema } from "../demo-citation-schema";

export interface IChargeSection extends ISection {
}

export interface IChargeSectionModel extends IChargeSection {
}

/** The one violation a page is for: the citation number it is issued under, when and where, and what was charged. */
export class ChargeSectionModel extends SectionModel implements IChargeSectionModel {
    private schema: DemoCitationFormSchema = this.getSchema<DemoCitationFormSchema>();

    /** Dealt by the host as the page comes into being, and never typed. */
    public readonly citationNumber: FieldDefinition<StringFieldModel> = this.schema.chargeFields.chargeCitationNumber;
    public readonly violationDate: FieldDefinition<StringFieldModel> = this.schema.chargeFields.chargeViolationDate;
    public readonly violationTime: FieldDefinition<StringFieldModel> = this.schema.chargeFields.chargeViolationTime;
    public readonly location: FieldDefinition<StringFieldModel> = this.schema.chargeFields.chargeLocation;
    public readonly statute: FieldDefinition<StringFieldModel> = this.schema.chargeFields.chargeStatute;
    public readonly description: FieldDefinition<StringFieldModel> = this.schema.chargeFields.chargeDescription;
    public readonly fine: FieldDefinition<NumberFieldModel> = this.schema.chargeFields.chargeFine;

    public getCitationNumber(): StringFieldModel { return this.get<StringFieldModel>(this.citationNumber); }
    public getDescription(): StringFieldModel { return this.get<StringFieldModel>(this.description); }
    public getFine(): NumberFieldModel { return this.get<NumberFieldModel>(this.fine); }
    public getLocation(): StringFieldModel { return this.get<StringFieldModel>(this.location); }
    public getStatute(): StringFieldModel { return this.get<StringFieldModel>(this.statute); }
    public getViolationDate(): StringFieldModel { return this.get<StringFieldModel>(this.violationDate); }
    public getViolationTime(): StringFieldModel { return this.get<StringFieldModel>(this.violationTime); }
}
