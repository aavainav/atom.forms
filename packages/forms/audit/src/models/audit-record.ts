import { IActor, IControllerActivityMap, IFormActivityMap, IFormIdentity, ISkippedFormSetting, FormMode, FormStatus, PrintLayout, ReportRole } from "@forms/core";

/** An activity that came with a change to the form gets the paths the change touched, which only the audit can work out. */
type WithChangedFields<TMap> = { readonly [K in keyof TMap]: TMap[K] & { readonly fields: ReadonlyArray<string> } };

/** Where a form stood when it was shown. */
interface IFormShown {
    readonly mode: FormMode;
    readonly status: FormStatus;
}

/** Identifies the form a record is about. */
export interface IAuditFormIdentity {
    /** The form instance's id, stable while it is worked on. */
    readonly id: string;
    /** How many times the report had been saved when this happened. */
    readonly revision: number;
    /** The name the form is registered under. */
    readonly name: string;
    /** The form's version. */
    readonly version: string;
}

/** A field a preset left alone, and why: `locked` when the host closed it, `answered` when the report already held an answer and the preset was not told to overwrite. */
export interface IPresetSkip {
    readonly field: string;
    readonly reason: "answered" | "locked";
}

/** Why a kept session was discarded: `declined` by the user, `expired` past the host's `maxAge`, or `stale` because the record moved on since. */
export type SessionDiscardReason = "declined" | "expired" | "stale";

/** Every kind of record and what it carries beyond `at` and `form`, including the kinds other packages report. Records name the fields touched, never what they held. */
export interface IAuditRecordMap extends IControllerActivityMap, WithChangedFields<IFormActivityMap> {
    /** Edits settled. `fields` are data-contract paths, such as `violatorSex` or `additionalViolations[1].violationDescription`. */
    "fields-edited": { readonly fields: ReadonlyArray<string> };
    /** The form was closed: unmounted, put away with the page, or replaced by another. `isDirty` says whether it still held changes that were never saved. */
    "form-closed": { readonly isDirty: boolean; readonly mode: FormMode; readonly status: FormStatus };
    /** The form was read from a record the host held. The counts are what came with it: audit records, comments and workflow entries. */
    "form-loaded": IFormShown & { readonly auditRecords: number; readonly comments: number; readonly transitions: number };
    /** The form was shown, and nothing said how it arrived. */
    "form-opened": IFormShown;
    /** A page the browser restored from its cache was shown again. */
    "form-restored": IFormShown;
    /** The form began without a record: `open` when there was nothing to load, `new` when the user started a new one, from `template` when they picked one. */
    "form-started": IFormShown & { readonly reason: "new" | "open"; readonly template?: string };
    /** A preset was deleted. */
    "preset-deleted": { readonly preset: string };
    /** A preset was saved from the report. `fields` are the data-contract paths it was saved from. */
    "preset-saved": { readonly preset: string; readonly fields: ReadonlyArray<string> };
    /** A preset left a field alone. */
    "preset-skipped": IPresetSkip & { readonly preset: string };
    /** The form left its print layout. */
    "print-ended": Record<never, never>;
    /** The form went into its print layout. `pageNames` is undefined when every page prints. */
    "print-started": { readonly layout: PrintLayout; readonly pageNames?: ReadonlyArray<string> };
    /** Another report was created for one of this report's people, such as a citation for a crash's driver. `page` is the lasting id of their page, never who they are; `reportForm` the form the new report is on. */
    "report-created": { readonly page: string; readonly reportForm: Required<IFormIdentity> };
    /** Report data was copied to the clipboard. `tab` is the id of the tab copied, such as `data` or `all`. */
    "report-data-copied": { readonly tab: string };
    /** Report data was shown. `tab` is the id of the tab that came into view, such as `data` or `audit`. */
    "report-data-viewed": { readonly tab: string };
    /** Saving the form failed. */
    "save-failed": Record<never, never>;
    /** The form was saved. */
    "saved": Record<never, never>;
    /** A session the host kept was discarded, and why. `takenAt` is when it was kept. */
    "session-discarded": { readonly reason: SessionDiscardReason; readonly takenAt: number };
    /** The form left out one of the host's settings: `unknown` when it has no such setting, `invalid` when the value is the wrong kind. */
    "setting-skipped": ISkippedFormSetting;
    /** The form's status changed while it was open. */
    "status-changed": { readonly from: FormStatus; readonly to: FormStatus };
    /** The form made a transition of its workflow. `transition` is the id it is made by, and `note` is what was kept with it. */
    "workflow-transition": { readonly transition: string; readonly from: FormStatus; readonly to: FormStatus; readonly note?: string };
}

/** The kinds of record there are. */
export type AuditRecordDetailKind = keyof IAuditRecordMap;

/** What happened: a kind, and what that kind carries. */
export type AuditRecordDetail = { [K in AuditRecordDetailKind]: { readonly kind: K } & IAuditRecordMap[K] }[AuditRecordDetailKind];

/** What every record carries. */
export interface IAuditRecordBase {
    /** When it happened, in milliseconds since the epoch. */
    readonly at: number;
    /** Who was using the report when it happened. Undefined when the host did not say who that was. */
    readonly by?: IActor;
    /** The form it happened to. */
    readonly form: IAuditFormIdentity;
    /** Identifies the record, so a host handed the same one twice can tell. */
    readonly id: string;
    /** Kept for troubleshooting a session -- where the officer was, how the report was laid out -- rather than read as the report's history; the History panel leaves it out. */
    readonly isDiagnostic: boolean;
    /** How the user stood to the report when it happened. */
    readonly role: ReportRole;
}

/** Something that happened to a form, as a host receives it. */
export type AuditRecord = IAuditRecordBase & AuditRecordDetail;
