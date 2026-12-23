import { IFormIdentity, IPopulateData, IReportData, IReportReference } from "@forms/core";

/** A form the host lets a report start another on, for one of its people, such as a citation or a warning for a crash's driver. */
export interface IChildForm {
    /** The form the new report is written on. */
    readonly identity: Required<IFormIdentity>;

    /** What a new report on it starts from before the person's answers go over it, such as the agency's default template; without it, it starts as the form makes itself. */
    read?(): Promise<IPopulateData<IReportData> | undefined>;
}

/** Where the host keeps the reports started for one of a report's people, and the forms they may be written on. */
export interface IChildReportStore {
    /** The forms a report can be started on for one of this report's people. Without any, "Start a report for a person" is not offered. */
    readonly forms: ReadonlyArray<IChildForm>;

    /** Creates a report the report editor built and numbered for one of this report's people, as a draft to open later, and adds `link` to this report's record (`linkedReports`), since a report closed to editing can't save it. Rejects with what went wrong. */
    create(report: IReportData, link: IReportReference): Promise<void>;
}
