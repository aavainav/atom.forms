import { IRecordStore, IReportEditorDataManager } from "../../src/services/report-editor";

/** What a test gives a data manager: any of its members, and any of its record store's. */
export interface IDataManagerMembers extends Omit<Partial<IReportEditorDataManager<any>>, "record"> {
    /** The record store's members; its `read` finds no record unless given one. */
    readonly record?: Partial<IRecordStore<any>>;
}

/** A data manager holding only what a test gives it: no store but those given, and a record store that finds no record unless given a `read`. */
export function dataManagerWith(members: IDataManagerMembers): IReportEditorDataManager<any> {
    return { audit: null, childReports: null, comments: null, formSettings: null, numbers: null, preferences: null, presets: null, snapshots: null, templates: null, ...members, record: { read: async () => undefined, ...members.record } };
}
