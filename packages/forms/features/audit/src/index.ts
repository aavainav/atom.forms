export * from "./components";
export * from "./module";
export * from "./services";

// no bootstrapper: the report editor mounts the recorder itself. importing the controller is what registers it with core.
export { editQuietPeriod, maxPendingRecords, IAuditController, AuditController } from "./controllers";

export { useAuditRecorder } from "./hooks";

export type {
    IAuditFormIdentity,
    IAuditRecordBase,
    IAuditRecordDescription,
    IAuditStore,
    IChangedFields,
    IFormClosed,
    IFormLoaded,
    IFormShown,
    IFormStarted,
    IPresetActivity,
    IPresetSaved,
    IPresetSkip,
    IPresetSkipped,
    IPrintStarted,
    IReportCreated,
    IReportDataActivity,
    ISessionActivity,
    ISessionDiscard,
    ITransitionTaken,
    AuditCategory,
    AuditDescriber,
    AuditRecord,
    AuditRecordDetail,
    AuditRecordDetailKind,
    AuditRecordOf,
    AuditTone,
    SessionDiscardReason
} from "./models";
