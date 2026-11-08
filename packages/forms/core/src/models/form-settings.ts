/** Settings every form has; each form type extends it with its own. */
export interface IFormSettings {}

/** A citation's settings. */
export interface ICitationFormSettings extends IFormSettings {
    /** Whether an additional page's shared sections are drawn locked, to be edited on the first page. */
    readonly locksAdditionalPages: boolean;
}

/** A crash report's settings. */
export interface ICrashFormSettings extends IFormSettings {}

/** A warning's settings. */
export interface IWarningFormSettings extends IFormSettings {}

/** What a host changes of a form's defaults; one the form doesn't have is skipped. */
export interface IFormSettingsOverrides extends Partial<ICitationFormSettings>, Partial<ICrashFormSettings>, Partial<IWarningFormSettings> {}

/** An override the form left out, and why. */
export interface ISkippedFormSetting {
    /** The override's name. */
    readonly key: string;
    /** "unknown": the form has no such setting; "invalid": the value is the wrong kind. */
    readonly reason: "invalid" | "unknown";
}

/** The form with the host's overrides laid over its defaults, and the overrides it skipped. */
export interface IAppliedFormSettings<TForm> {
    /** The form carrying its settings. */
    readonly form: TForm;
    /** The overrides it left out. */
    readonly skipped: ReadonlyArray<ISkippedFormSetting>;
}
