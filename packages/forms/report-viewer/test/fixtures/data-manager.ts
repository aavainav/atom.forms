import { IReportViewerDataManager } from "../../src/services/report-viewer";

/** A data manager holding only what a test gives it, and a `read` that finds no record unless given one. */
export function dataManagerWith(members: Partial<IReportViewerDataManager<any>>): IReportViewerDataManager<any> {
    return { read: async () => undefined, ...members };
}
