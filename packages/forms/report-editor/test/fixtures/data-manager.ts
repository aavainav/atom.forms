import { IReportEditorDataManager } from "../../src/services/report-editor";

/** A data manager holding only what a test gives it, and a `read` that finds no record unless given one. */
export function dataManagerWith(members: Partial<IReportEditorDataManager<any>>): IReportEditorDataManager<any> {
    return { read: async () => undefined, ...members };
}
