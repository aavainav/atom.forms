import {
    IActor,
    IArrivalCounts,
    IChange,
    IControllerActivityMap,
    IFormActivityMap,
    IFormIdentity,
    ISkippedFormSetting,
    FormMode,
    FormStatus,
    PersonalInformationKind,
    PrintLayout,
    ReportRole
} from "@forms/core";

/** An activity that came with a change to the form gets the paths the change touched, which only the audit can work out. */
type WithChangedFields<TMap> = { readonly [K in keyof TMap]: TMap[K] & IChangedFields };

/** The fields something touched. */
export interface IChangedFields {
    /** Data-contract paths, such as `violatorSex` or `additionalViolations[1].violationDescription`. */
    readonly fields: ReadonlyArray<string>;
}

/** Where a form stood when it was shown. */
export interface IFormShown {
    /** The mode it was in. */
    readonly mode: FormMode;
    /** The status it had. */
    readonly status: FormStatus;
}

/** A form that stopped being shown. */
export interface IFormClosed extends IFormShown {
    /** Whether it still held changes that were never saved. */
    readonly isDirty: boolean;
}

/** A form read from a record the host held, and what came with the record. */
export interface IFormLoaded extends IArrivalCounts, IFormShown {}

/** A form begun without a record. */
export interface IFormStarted extends IFormShown {
    /** `open` when there was nothing to load, `new` when the user started a new one. */
    readonly reason: "new" | "open";
    /** The host template it was started from; absent when it began from the form's own default. */
    readonly template?: string;
}

/** Identifies the form a record is about. */
export interface IAuditFormIdentity {
    /** The form instance's id, stable while it is worked on. */
    readonly id: string;
    /** The number the report goes by, such as its crash report or citation number (`getReportNumber()`); left out until it has one. Kept, unlike a field's value, since it names the report rather than describing anyone. */
    readonly reportNumber?: string;
    /** How many times the report had been saved when this happened. */
    readonly revision: number;
    /** The name the form is registered under. */
    readonly name: string;
    /** The form's version. */
    readonly version: string;
}

/** Something done with a preset. */
export interface IPresetActivity {
    /** The preset's id. */
    readonly preset: string;
}

/** A preset saved from the report. */
export interface IPresetSaved extends IChangedFields, IPresetActivity {}

/** A field a preset left alone, and why. */
export interface IPresetSkip {
    /** The data-contract path of the field. */
    readonly field: string;
    /** `locked` when the host closed it, `answered` when the report already held an answer and the preset was not told to overwrite. */
    readonly reason: "answered" | "locked";
}

/** A field a preset left alone, and the preset. */
export interface IPresetSkipped extends IPresetActivity, IPresetSkip {}

/** The form going into its print layout. */
export interface IPrintStarted {
    /** The id of the copy printed. */
    readonly copyId: string;
    /** The name of the copy printed, kept so the record reads without the form. */
    readonly copyName: string;
    /** The layout it printed in. */
    readonly layout: PrintLayout;
    /** The pages printed, by definition name; undefined when every page prints. */
    readonly pageNames?: ReadonlyArray<string>;
    /** The kinds of personal information blacked out on it; empty when nothing was. */
    readonly redacts: ReadonlyArray<PersonalInformationKind>;
}

/** Another report created for one of this report's people. */
export interface IReportCreated {
    /** The lasting id of their page, never who they are. */
    readonly page: string;
    /** The form the new report is on. */
    readonly reportForm: Required<IFormIdentity>;
}

/** Something done in the report data dialog. */
export interface IReportDataActivity {
    /** The id of the tab, such as `data`, `audit` or `all`. */
    readonly tab: string;
}

/** Something done with a session the host kept. */
export interface ISessionActivity {
    /** When it was kept, in milliseconds since the epoch. */
    readonly takenAt: number;
}

/** A kept session that was discarded, and why. */
export interface ISessionDiscard extends ISessionActivity {
    /** Why it was discarded. */
    readonly reason: SessionDiscardReason;
}

/** A transition the form took in its workflow, from one status to another. */
export interface ITransitionTaken extends IChange<FormStatus> {
    /** What was kept with it. */
    readonly note?: string;
    /** What the form's workflow calls the transition, such as "Submit for review"; left out when the workflow names no such transition. */
    readonly title?: string;
    /** The id of the transition it was made by. */
    readonly transition: string;
}

/** Why a kept session was discarded: `declined` by the user, `expired` past the host's `maxAge`, or `stale` because the record moved on since. */
export type SessionDiscardReason = "declined" | "expired" | "stale";

/** Every kind of record and what it carries beyond `at` and `form`, including the kinds other packages report. Records name the fields touched, never what they held. */
export interface IAuditRecordMap extends IControllerActivityMap, WithChangedFields<IFormActivityMap> {
    /** Edits settled. */
    "fields-edited": IChangedFields;
    /** The form was closed: unmounted, put away with the page, or replaced by another. */
    "form-closed": IFormClosed;
    /** The form was read from a record the host held. */
    "form-loaded": IFormLoaded;
    /** The form was shown, and nothing said how it arrived. */
    "form-opened": IFormShown;
    /** A page the browser restored from its cache was shown again. */
    "form-restored": IFormShown;
    /** The form began without a record. */
    "form-started": IFormStarted;
    /** A preset was deleted. */
    "preset-deleted": IPresetActivity;
    /** A preset was saved from the report. */
    "preset-saved": IPresetSaved;
    /** A preset left a field alone. */
    "preset-skipped": IPresetSkipped;
    /** The form left its print layout. */
    "print-ended": Record<never, never>;
    /** The form went into its print layout. */
    "print-started": IPrintStarted;
    /** Another report was created for one of this report's people, such as a citation for a crash's driver. */
    "report-created": IReportCreated;
    /** Report data was copied to the clipboard. */
    "report-data-copied": IReportDataActivity;
    /** Report data was shown, as a tab came into view. */
    "report-data-viewed": IReportDataActivity;
    /** Saving the form failed. */
    "save-failed": Record<never, never>;
    /** The form was saved. */
    "saved": Record<never, never>;
    /** A session the host kept was discarded. */
    "session-discarded": ISessionDiscard;
    /** The form left out one of the host's settings: `unknown` when it has no such setting, `invalid` when the value is the wrong kind. */
    "setting-skipped": ISkippedFormSetting;
    /** The form's status changed while it was open. */
    "status-changed": IChange<FormStatus>;
    /** The form made a transition of its workflow. */
    "workflow-transition": ITransitionTaken;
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
