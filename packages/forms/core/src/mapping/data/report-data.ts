import { IForm } from "../../models/form";
import { IWorkflowStamp } from "../../models/workflow";
import { IReportReference } from "./citation-prefill";

/** Defines the minimum shape of report data needed to resolve and render a form via the form catalog; additional form-specific fields are expected but are not modeled here. */
export interface IReportData extends IForm {
    readonly [key: string]: unknown;
    /** The reports written from this one, such as a crash's citations, each `pageId` the page on this report it was written for; left out until there is one. */
    readonly linkedReports?: ReadonlyArray<IReportReference>;
    /** The report this one was written from, such as the crash a citation came out of. A report started on its own leaves it out. */
    readonly source?: IReportReference;
    /** The history of the report in its workflow. A form without a workflow leaves it out. */
    readonly workflow?: IWorkflowStamp;
}
