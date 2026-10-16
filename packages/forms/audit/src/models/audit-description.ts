import { AuditRecordDetailKind, IAuditRecordBase, IAuditRecordMap } from "./audit-record";

/** Which set of entries a record is shown with. */
export type AuditCategory = "changes" | "workflow" | "review" | "checks" | "activity";

/** A record put into words for a person. */
export interface IAuditRecordDescription {
    readonly category: AuditCategory;
    /** One line under the title, such as "Draft → In review". */
    readonly detail?: string;
    /** The data-contract paths it touched. */
    readonly fields?: ReadonlyArray<string>;
    /** What was kept with it, such as a transition's note. */
    readonly note?: string;
    /** What happened, such as "Edited 3 fields". */
    readonly title: string;
}

/** A record of one kind. */
export type AuditRecordOf<K extends AuditRecordDetailKind> = IAuditRecordBase & { readonly kind: K } & IAuditRecordMap[K];

/** Describes one kind of record; undefined leaves it out of what a person is shown. */
export type AuditDescriber<K extends AuditRecordDetailKind> = (record: AuditRecordOf<K>) => IAuditRecordDescription | undefined;
