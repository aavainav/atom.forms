export * from "./module";
export * from "./services";
export * from "./controllers";
export * from "./components";
export * from "./setup";

// so a host can set the report editor up, and its own features reach the report editor's services, without depending on the packages beneath
export { useService } from "@common/react";
export type { IFormPackage } from "@forms/catalog";
export type { ISpeechRecognizer } from "@forms/core";
export type { IPrintingOptions } from "@forms/feature-printing";

// so a host can subscribe, keep the history, and put records into words, without depending on @forms/feature-audit
export { IAuditDescriptionService, IAuditService } from "@forms/feature-audit";
export type { AuditCategory, AuditRecord, AuditTone, IAuditFormIdentity, IAuditStore } from "@forms/feature-audit";

// so a host can keep the reports started for a report's people without depending on @forms/feature-create-report
export type { IChildForm, IChildReportStore } from "@forms/feature-create-report";

// so a host can keep presets, and apply one from its own launcher, without depending on @forms/feature-presets
export { IPresetService } from "@forms/feature-presets";
export type { IPresetPlan, IPresetStore, IReportPreset } from "@forms/feature-presets";

// so a host can keep comments beside a record, and write its assistant, without depending on @forms/feature-review
export type { ICommentStore, ICrossCheckFinding, IReportAssistant, IReportTranscript, IReviewComment, ITranscriptField, ReviewTarget } from "@forms/feature-review";

// so a host can follow its own theme, or set the report editor's, without depending on @forms/feature-day-night-mode
export { IThemeService } from "@forms/feature-day-night-mode";
export type { Theme } from "@forms/feature-day-night-mode";

// so a host can say who is using a report, or read what onPreferencesChanged raises, without reaching into core
export type { IActor, IUserPreferences } from "@forms/core";

// so a host can write an editor adapter without reaching into core or depending on @forms/feature-external-editors
export type { IExternalContent } from "@forms/core";
export type { IExternalEditor, IExternalEditorSession } from "@forms/feature-external-editors";

// so a host can raise its own modals and notifications without depending on @forms/workbench
export { IModalService, INotificationService } from "@forms/workbench";
export type { IConfirmOptions, IModal, IModalEvent, IModalOptions, ISaveChangesOptions, IWorkbenchNotification, IWorkbenchNotificationItem } from "@forms/workbench";
