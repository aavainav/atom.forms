import { FieldDefinition, ISection, NumberFieldModel, SectionModel, StringFieldModel } from "@forms/core";
import { TR310FormSchema } from "../tr310-form-schema";

export interface IHeaderSection extends ISection {
}

export interface IHeaderSectionModel extends IHeaderSection {
}

/** Represents the model for the header of the TR-310, carrying the page and version numbering and the times the report records. */
export class HeaderSectionModel extends SectionModel implements IHeaderSectionModel {
    private schema: TR310FormSchema = this.getSchema<TR310FormSchema>();

    public readonly pageNumber: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerPageNumber;
    public readonly pageCount: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerPageCount;
    public readonly version: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerVersion;
    public readonly unitCount: FieldDefinition<NumberFieldModel> = this.schema.headerFields.headerUnitCount;
    public readonly crashReportNumber: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerCrashReportNumber;
    public readonly amended: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerAmended;
    public readonly corrected: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerCorrected;
    public readonly officerNotifiedDate: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerOfficerNotifiedDate;
    public readonly officerNotifiedTime: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerOfficerNotifiedTime;
    public readonly officerArrivedDate: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerOfficerArrivedDate;
    public readonly officerArrivedTime: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerOfficerArrivedTime;
    public readonly roadwayClearedDate: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerRoadwayClearedDate;
    public readonly roadwayClearedTime: FieldDefinition<StringFieldModel> = this.schema.headerFields.headerRoadwayClearedTime;

    public getPageNumber(): StringFieldModel { return this.get<StringFieldModel>(this.pageNumber); }
    public getPageCount(): StringFieldModel { return this.get<StringFieldModel>(this.pageCount); }
    public getVersion(): StringFieldModel { return this.get<StringFieldModel>(this.version); }
    public getUnitCount(): NumberFieldModel { return this.get<NumberFieldModel>(this.unitCount); }
    public getCrashReportNumber(): StringFieldModel { return this.get<StringFieldModel>(this.crashReportNumber); }
    public getAmended(): StringFieldModel { return this.get<StringFieldModel>(this.amended); }
    public getCorrected(): StringFieldModel { return this.get<StringFieldModel>(this.corrected); }
    public getOfficerNotifiedDate(): StringFieldModel { return this.get<StringFieldModel>(this.officerNotifiedDate); }
    public getOfficerNotifiedTime(): StringFieldModel { return this.get<StringFieldModel>(this.officerNotifiedTime); }
    public getOfficerArrivedDate(): StringFieldModel { return this.get<StringFieldModel>(this.officerArrivedDate); }
    public getOfficerArrivedTime(): StringFieldModel { return this.get<StringFieldModel>(this.officerArrivedTime); }
    public getRoadwayClearedDate(): StringFieldModel { return this.get<StringFieldModel>(this.roadwayClearedDate); }
    public getRoadwayClearedTime(): StringFieldModel { return this.get<StringFieldModel>(this.roadwayClearedTime); }
}
