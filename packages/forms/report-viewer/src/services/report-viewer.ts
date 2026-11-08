import { ComponentType } from "react";
import { openJson } from "@common/crypto";
import { IAuditController, AuditRecord } from "@forms/audit";
import { IFormCatalogService, IResolvedFormCatalogItem } from "@forms/catalog";
import {
    IActor,
    IController,
    IControllerManager,
    IControllerToken,
    IAppliedFormSettings,
    IFieldLocation,
    IForm,
    IFormController,
    IFormIdentity,
    IFormSettingsOverrides,
    IMigrationController,
    IMigrationResult,
    IModalOptions,
    INavigationController,
    IOptionValue,
    IPagePosition,
    IPopulateData,
    IReportData,
    IReportPrefill,
    IReportPrefillViolation,
    IReportReference,
    ISkippedFormSetting,
    IUserPreferences,
    ControllerSnapshots,
    FormArrival,
    FormModel,
    FormStatus,
    FormType,
    PageDefinition,
    ReadOnlyFields,
    ReportRole,
    RuleIssueCollection,
    TooltipPlacement
} from "@forms/core";
import { IReviewComment, IReviewController } from "@forms/review";
import { IValueListService } from "@forms/value-lists";
import { IViolationService } from "@forms/violations";
import { IWorkflowService } from "@forms/workflow";
import { createService, Singleton } from "@shrub/core";

import { ISaveController } from "../controllers/save-controller";

declare module "@forms/core" {
    interface IFormActivityMap {
        /** A preset was applied to the report. `preset` is its id; the fields it changed are worked out from the form. */
        "preset-applied": { readonly preset: string };
        /** A session the host kept was resumed over the report. `takenAt` is when it was kept; the fields it changed are worked out from the form. */
        "session-restored": { readonly takenAt: number };
    }
}

export type ReadReason = "open" | "new";
/** How a kept snapshot stands to the report loaded: `same` to resume, `expired` once past the host's age, `stale` once the report was saved again, `other` for another report's. */
export type SnapshotMatch = "expired" | "other" | "same" | "stale";

export const IReportViewerService = createService<IReportViewerService>("forms-report-viewer-service");
export const IReportViewerOptionRegistrationService = createService<IReportViewerOptionRegistrationService>("forms-report-viewer-option-registration-service");

/** A form the host lets a report start another on, for one of its people, such as a citation or a warning for a crash's driver. */
export interface IChildForm {
    /** The form the new report is written on. */
    readonly identity: Required<IFormIdentity>;

    /** What a new report on it starts from before the person's answers go over it, such as the agency's default template; without it, it starts as the form makes itself. */
    read?(): Promise<IPopulateData<IReportData> | undefined>;
}

/** The host's side of a record: where it is read from and written back to, one per record. */
export interface IReportViewerDataManager<TData extends object = IReportData> {
    /** The forms a report can be started on for one of this report's people. Without any, "Start a report for a person" is not offered. */
    readonly childForms?: ReadonlyArray<IChildForm>;
    /** Where the user's preferences are kept. Without it they start empty and last as long as the report is open. */
    readonly preferences?: IUserPreferencesStore;
    /** Where the report is kept as the user left it, to resume after a crash or a closed tab. Without it nothing is kept. */
    readonly snapshots?: ISessionSnapshotStore;

    /** The next number from the sequence the host keeps for the form, for a box it numbers, such as a charge's ticket number: a new report's first page, and each page the user adds. Never one dealt before, even one never saved. A number dealt to a report that is never saved (closed, refreshed untouched, or lost to a crash) isn't released; one that never appears in a saved report is the host's to void. Rejects when none can be had, leaving the box blank for a retry. Without it those boxes stay empty. */
    assignNumber?(identity: Required<IFormIdentity>, page: IPagePosition): Promise<string>;
    /** Keeps a report the viewer built and numbered for one of this report's people, as a draft to open later, and adds `link` to this report's record (`linkedReports`), since a report closed to editing can't save it. Rejects with what went wrong. Without it "Start a report for a person" is not offered. */
    createReport?(report: IReportData, link: IReportReference): Promise<void>;
    /** Deletes a preset the user saved. Without it a personal preset cannot be deleted. */
    deletePreset?(id: string): Promise<void>;
    /** Reads the host's record in the form's own contract: `"open"` on first load, `"new"` (from `template`, if picked) for a blank form. */
    read(reason: ReadReason, template?: string): Promise<IReadDataResult<TData> | undefined>;
    /** The form's settings for the user's agency and state, laid over the form's defaults as each report is built: opened, started new, or started for a person. A rejection fails the load, as `read`'s does. Without it the form keeps its defaults. */
    readFormSettings?(form: IForm): Promise<IFormSettingsOverrides>;
    /** Lists the presets a user can apply to the report they are writing, data and all. Without it the presets option is not offered. */
    readPresets?(): Promise<ReadonlyArray<IReportPreset<TData>>>;
    /** Lists the templates a new report can start from. Without it, only the form's own default is offered. */
    readTemplates?(): Promise<ReadonlyArray<IReportTemplate>>;
    /** A number the host gave a page the user removed, and the page it was on, for the host to void or return as its rules say. */
    releaseNumber?(identity: Required<IFormIdentity>, number: string, page: IPagePosition): Promise<void>;
    /** Hands the form's extracted data back to the host when the report is saved, unless the host has a `writeBundle`. Answers `errors` for a report it didn't keep, such as one holding a number already in use, and rejects only when the write itself failed. A manager with neither leaves the form unsaveable. */
    write?(data: IReportData): Promise<IWriteResult | void>;
    /** Hands the audit records raised since the last write back to the host, after each settled batch of them. Append-only: the host adds them to what it holds, matching by id, and is never handed a record twice once it has taken it. */
    writeAudit?(records: ReadonlyArray<AuditRecord>): Promise<void>;
    /** Hands the whole report back to the host in one call when it is saved, in place of `write`, answering as `write` does. For a host that keeps a report as one document. */
    writeBundle?(bundle: IReportBundle): Promise<IWriteResult | void>;
    /** Hands the review comments back to the host each time one is added, resolved or reopened, all of them each time. They are review metadata, never part of what `write` receives. */
    writeComments?(comments: ReadonlyArray<IReviewComment>): Promise<void>;
    /** Keeps a preset the user saved from the report, and may refuse by throwing. Without it the panel offers no way to save one. */
    writePreset?(preset: IReportPreset<TData>): Promise<void>;
}

/** Where the host keeps the user's preferences, which follow them across every report they open. */
export interface IUserPreferencesStore {
    /** Reads the user's preferences; nothing when they have none yet. */
    read(): Promise<IUserPreferences | undefined>;
    /** Keeps the user's preferences, all of them each time, whenever a feature changes them. */
    write(preferences: IUserPreferences): Promise<void>;
}

/** The report as the user left it, for resuming where they were. */
export interface ISessionSnapshot {
    /** What each controller keeps: the comments, the session's audit records, the page and panel showing. */
    readonly controllers: ControllerSnapshots;
    /** The unsaved data, with the record's id and the revision it was based on stamped on it, as `write` receives it. */
    readonly data: IReportData;
    /** The field the user was in. */
    readonly focus?: IFieldLocation;
    /** When it was taken, in milliseconds since the epoch. */
    readonly takenAt: number;
    /** The variant the form was in, for a form that has them. */
    readonly variant?: string;
    /** The shape of the snapshot, for a host reading one back. */
    readonly version: 1;
}

/** Where the host keeps the report as the user left it, one per record: encrypted text it cannot read, and the key to it. */
export interface ISessionSnapshotStore {
    /** How long, in milliseconds, a snapshot may wait to be resumed; an older one is discarded as it is read. The agency's to choose: about 72 hours covers days off between shifts, and `Infinity` keeps one until it is resumed or cleared. */
    readonly maxAge: number;

    /** Forgets the snapshot, once the report is saved or the user declines it. */
    clear(): Promise<void>;
    /** The key snapshots are encrypted with: one the agency's server gives the officer, held in memory, never kept beside them. */
    getKey(): Promise<CryptoKey>;
    /** Reads the encrypted snapshot; nothing when there is none. */
    read(): Promise<string | undefined>;
    /** Keeps the encrypted snapshot, in place of any kept before. */
    write(text: string): Promise<void>;
}

/** What a data manager's `read` returns: the record, and everything else the host holds for it, in one object. */
export interface IReadDataResult<TData extends object = IReportData> extends IPopulateData<TData> {
    /** The audit history of the report, for the history to carry on from. Shown, never written back. */
    readonly audit?: ReadonlyArray<AuditRecord>;
    /** The review comments made on the report. */
    readonly comments?: ReadonlyArray<IReviewComment>;
}

/** What every write error carries; return a `WriteError`, which names its kind. */
export interface IWriteError {
    /** What the officer is told, as the host words it. */
    readonly message: string;
}

/** Numbers the host dealt that are already in use: the viewer replaces them before telling the officer. */
export interface INumbersInUseError extends IWriteError {
    readonly kind: "numbers-in-use";
    /** The numbers in use, as the report holds them. */
    readonly numbers: ReadonlyArray<string>;
}

/** Anything else the host wants the officer told. */
export interface IHostWriteError extends IWriteError {
    readonly kind: "host";
}

/** Why the host didn't keep the report, by kind. */
export type WriteError = INumbersInUseError | IHostWriteError;

/** What the host found when it went to keep the report. */
export interface IWriteResult {
    /** Why it wasn't kept; empty or omitted when it was. */
    readonly errors?: ReadonlyArray<WriteError>;
}

/** The host's answer when it didn't keep the report: every error it gave, worded as it gave them. */
export class ReportNotKeptError extends Error {
    constructor(readonly errors: ReadonlyArray<WriteError>) {
        super(errors.map(error => error.message).join(" "));
    }
}

/** Data the user can apply to the report they are writing. */
export interface IReportPreset<TData extends object = IReportData> {
    /** What the preset sets, in the form's own contract. A list of pages is paired with the report's by position. */
    readonly data: Partial<TData>;
    /** Says a little more about what the preset sets, shown under its title. */
    readonly description?: string;
    /** The heading the preset is listed under in the panel. */
    readonly group?: string;
    /** Identifies the preset, and is what the audit records when it is applied. */
    readonly id: string;
    /** One the current user saved, listed under "My presets" and open to being deleted. */
    readonly isPersonal?: boolean;
    /** Which of `data` the host considers settled: applying the preset locks them. A personal preset never has any. */
    readonly readOnlyFields?: ReadOnlyFields<TData>;
    /** What the preset is called in the panel. */
    readonly title: string;
    /** The variants of the form the preset is for, by id. The form's default variant when omitted; ignored for a form with no variants. */
    readonly variants?: ReadonlyArray<string>;
}

/** A starting point the host offers for a new report; the data behind it comes from `read`. */
export interface IReportTemplate {
    /** Says a little more about what the template starts a report with, shown under its title. */
    readonly description?: string;
    /** The heading the template is listed under in the picker. */
    readonly group?: string;
    /** Identifies the template, and is what `read` is given when it is picked. */
    readonly id: string;
    /** Replaces the form's own default as what a new report starts from, hiding it, and is preselected in the picker. At most one. */
    readonly isDefault?: boolean;
    /** What the template is called in the picker. */
    readonly title: string;
}

/** Everything the report viewer holds about a report, as one object: what a host is handed to keep it as a document, or to export it. */
export interface IReportBundle {
    /** The audit history: what was loaded for the report, then what has been raised since. */
    readonly audit: ReadonlyArray<AuditRecord>;
    /** Every review comment. */
    readonly comments: ReadonlyArray<IReviewComment>;
    /** The report's data, with the identity and status stamped on it, as `write` receives it. */
    readonly data: IReportData;
    /** When the bundle was made, in milliseconds since the epoch. */
    readonly exportedAt: number;
    /** The shape of the bundle, for a host reading one back to tell which it is. */
    readonly version: 1;
}

/** Describes a form resolved from the form catalog and ready to render. */
export interface IInitialForm {
    /** The audit history the host held for the report, if any. */
    readonly audit?: ReadonlyArray<AuditRecord>;
    /** The catalog item the form was resolved from; printing and violations resolve against this, not the form. */
    readonly catalogItem: IResolvedFormCatalogItem;
    /** The review comments the host held for the report, if any. */
    readonly comments?: ReadonlyArray<IReviewComment>;
    /** The form model -- self-describing: its own mapper, value-list ids and violation list travel with it. */
    readonly form: FormModel<any>;
    /** How the record was brought up to the form's edition when it was read; undefined when there was no record. */
    readonly migration?: IMigrationResult;
    /** Why the host was asked: `open` for a first load, `new` for starting a new form. */
    readonly reason: ReadReason;
    /** The host's settings the form left out, for the audit to record as it opens. */
    readonly skippedSettings: ReadonlyArray<ISkippedFormSetting>;
    /** The report as the user left it, if the host kept one, read as the form loaded; "unreadable" when it couldn't be opened. */
    readonly snapshot?: ISessionSnapshot | "unreadable";
    /** The template a new form was started from, if the user picked one. */
    readonly template?: string;
    /** The variant a new form was started as, if the form has them and the user picked one. */
    readonly variant?: string;
    /** The component used to render the form. */
    readonly Component: ComponentType;
}

export interface IReportViewerService {
    /** Whether the form's data can be extracted -- true once it carries a mapper. */
    canExtractData: (form: FormModel<any>) => boolean;
    /** Whether the form has review to show: a reviewable form always does, an editable one only when the host can keep comments for its officer to resolve, and a viewable one never. */
    canReview: (form: FormModel<any>, dataManager?: IReportViewerDataManager<any>) => boolean;
    /** Whether the form can be saved -- true once it carries a mapper and the data manager can write, by `write` or `writeBundle`. */
    canSaveForm: (form: FormModel<any>, dataManager?: IReportViewerDataManager<any>) => boolean;
    /** Starts a report on the child form for the person, numbered by the host, hands it to the host and links this report to it. Rejects, handing back any numbers it was dealt, when a number couldn't be had or the host refused it. */
    createReport: (controllers: IControllerManager, child: IChildForm, pageId: string, dataManager: IReportViewerDataManager<any>) => Promise<FormModel<any>>;
    /** Extracts the form's published data, unpersisted -- what `save` sends to the data manager. */
    extractData: (form: FormModel<any>) => IReportData;
    /** How a loaded form arrived, for the audit to say of it: loaded when it was saved before, or started when it never was, from the template and as the variant the user picked if they did. A new form is started even when the host gave it defaults to start from. */
    getArrival: (initialForm: IInitialForm) => FormArrival;
    /** Gathers everything held about the report -- its data, the audit history and the review comments -- into one object, unpersisted. */
    getBundle: (form: FormModel<any>, controllers: IControllerManager) => IReportBundle;
    /** The form's options, in the order the bar renders them. */
    getOptions: (context: IReportViewerOptionContext, overrides?: ReportViewerOptionRuleOverrides) => Array<IReportViewerOption>;
    /** The context options are decided in: the form as it stands, its host, and how the user stands to it. */
    getOptionContext: (controllers: IControllerManager, dataManager?: IReportViewerDataManager<any>) => IReportViewerOptionContext;
    /** The controllers whether an option shows is worked out from: the form, which the rules read, and what each option's `dependencies` names. */
    getOptionDependencies: () => ReadonlyArray<IControllerToken<IController>>;
    /** How a snapshot stands to a loaded form, against how long the host keeps one: the same report from the revision loaded, one kept too long, another report, or the same report since saved again. */
    getSnapshotMatch: (snapshot: ISessionSnapshot, form: FormModel<any>, maxAge: number) => SnapshotMatch;
    /** Whether the identified option is offered: its rules, the host's over them, then its `canShow`. False for an id never registered. */
    isOptionShown: (id: string, context: IReportViewerOptionContext, overrides?: ReportViewerOptionRuleOverrides) => boolean;
    /** Resolves, builds and populates the identified form, shaped as `variant` before the data goes in. */
    loadForm: <TData extends object>(identity: IFormIdentity, dataManager?: IReportViewerDataManager<TData>, reason?: ReadReason, template?: string, variant?: string) => Promise<IInitialForm>;
    /** Swaps a loaded form into the controllers, with how it arrived, the history the host held for it and the settings it left out. */
    openForm: (controllers: IControllerManager, initialForm: IInitialForm) => void;
    /** Loads the audit history and comments the host held into the controllers, replacing any held before. */
    restoreHistory: (controllers: IControllerManager, initialForm: IInitialForm) => void;
    /** Puts the report back as the snapshot left it: its data over the loaded record in one change, what the controllers kept, then the focus. */
    resumeSnapshot: (controllers: IControllerManager, snapshot: ISessionSnapshot) => Promise<void>;
    /** Saves the report a revision on and tells the audit; rejects, leaving the report as it was, if the write fails or the host cannot write. */
    save: (controllers: IControllerManager, dataManager?: IReportViewerDataManager<any>) => Promise<void>;
    /** Takes the report as it stands, with the field in focus, for the host to keep. */
    takeSnapshot: (controllers: IControllerManager, focusedFieldId?: string) => ISessionSnapshot;
    /** Makes the transition and saves it when the host can write, both or neither; rejects, leaving the report as it was. */
    transition: (controllers: IControllerManager, id: string, by: IActor, issues: RuleIssueCollection, dataManager?: IReportViewerDataManager<any>) => Promise<void>;
}

/** Describes an option offered in the report viewer's options bar, in the order the bar renders them. */
/** When an option is offered. Each list narrows it; a list left out does not. */
export interface IReportViewerOptionRules {
    /** Whether it is offered at all; a host turns on an option that is off by default. Default true. */
    readonly enabled?: boolean;
    /** The form types it is offered on, such as "crash" or "citation". */
    readonly formTypes?: ReadonlyArray<FormType>;
    /** The roles it is offered to. */
    readonly roles?: ReadonlyArray<ReportRole>;
    /** The statuses it is offered in, such as "draft". */
    readonly statuses?: ReadonlyArray<FormStatus>;
}

/** What an option's `canShow` is handed: the form as it stands, its controllers, its host, and how the user stands to it. */
export interface IReportViewerOptionContext {
    readonly controllers: IControllerManager;
    readonly dataManager?: IReportViewerDataManager<any>;
    readonly form: FormModel<any>;
    readonly role: ReportRole;
}

/** The host's changes to the report viewer's own rules for its options, by option id. */
export type ReportViewerOptionRuleOverrides = Readonly<Record<string, IReportViewerOptionRules>>;

/** The groups the toolbar sorts its options into, in the order it shows them. */
export type ReportViewerOptionGroup = "entry" | "checks" | "report" | "display";

export interface IReportViewerOption {
    /** Identifies the option; registering the same id twice throws. */
    readonly id: string;
    /** What the option is called, shown as its tooltip and by anything listing what a form offers. */
    readonly title: string;
    /** The toolbar group it sits in, kept apart from the others by a divider. */
    readonly group: ReportViewerOptionGroup;
    /** The component rendered for the option. Every one of them is loaded lazily, so the bar renders them under a suspense boundary. */
    readonly Component: ComponentType<IReportViewerOptionProps>;
    /** When it is offered, in the terms most options need: role, status, form type. Offered always when omitted. */
    readonly rules?: IReportViewerOptionRules;
    /** The controllers `canShow` reads besides the form, so the bar asks again when one changes. */
    readonly dependencies?: ReadonlyArray<IControllerToken<IController>>;

    /** Anything the rules cannot say -- whether the host has presets, whether there are comments yet -- asked after them. */
    readonly canShow?: (context: IReportViewerOptionContext) => boolean;
}

/** Where the options bar's options are registered: the built-ins by `ReportViewerModule`, and a host's own. */
export interface IReportViewerOptionRegistrationService {
    /** Registers an option to render in the report viewer's options bar. Registering the same id twice throws. */
    registerOption: (option: IReportViewerOption) => void;
}

/** Defines the props handed to every panel mounted at the report viewer's root. */
export interface IReportViewerPanelProps {
    /** The catalog item the form was loaded from, which carries its identity. */
    readonly catalogItem: IResolvedFormCatalogItem;
    /** Reports a failure to the user through the report viewer's own notifications. */
    readonly onError: (message: string) => void;
}

/** Defines the props handed to every option rendered in the report viewer's options bar. */
export interface IReportViewerOptionProps extends IReportViewerPanelProps {
    /** The name the option is offered under, which it shows as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as the toolbar lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
    /** The data manager the form was rendered with, if any. Save writes through it. */
    readonly dataManager?: IReportViewerDataManager<any>;
    /** Who is using the report, which a change to it is attributed to. Without one a transition cannot be made. */
    readonly user?: IActor;

    /** Opens a modal at the report viewer's root -- never inside the toolbar, which is a stacking context. */
    readonly showModal: (options: IModalOptions) => void;
}

@Singleton
export class ReportViewerService implements IReportViewerService, IReportViewerOptionRegistrationService {
    private readonly options = new Map<string, IReportViewerOption>();

    constructor(
        @IFormCatalogService private readonly formCatalogService: IFormCatalogService,
        @IValueListService private readonly valueListService: IValueListService,
        @IViolationService private readonly violationService: IViolationService,
        @IWorkflowService private readonly workflowService: IWorkflowService) {
    }

    canExtractData(form: FormModel<any>): boolean {
        return !!form.mapper;
    }

    canReview(form: FormModel<any>, dataManager?: IReportViewerDataManager<any>): boolean {
        return form.mode === "reviewable" || (form.mode === "editable" && (!!dataManager?.writeComments || !!dataManager?.writeBundle));
    }

    canSaveForm(form: FormModel<any>, dataManager?: IReportViewerDataManager<any>): boolean {
        return !!form.mapper && (!!dataManager?.write || !!dataManager?.writeBundle);
    }

    async createReport(controllers: IControllerManager, child: IChildForm, pageId: string, dataManager: IReportViewerDataManager<any>): Promise<FormModel<any>> {
        const formController = controllers.getFormController();
        const prefill = formController.form.getPrefill(pageId);

        if (!prefill || !dataManager.createReport) {
            throw new Error("The report could not be created.");
        }

        const report = await this.buildReport(child, prefill, dataManager);
        const link: IReportReference = { identity: child.identity, id: report.id!, pageId, reportNumber: report.getReportNumber() };

        try {
            // a box still waiting means the host couldn't number it: a citation's ticket, a warning's number
            if (report.getUnassignedNumbers().length > 0) {
                throw new Error("A number could not be assigned to the report.");
            }

            // kept as saved, so it opens on the numbers it was given rather than being dealt new ones
            await dataManager.createReport(this.extractData(report.incrementRevision()), link);
        }
        catch (error) {
            await this.releaseNumbers(report, child.identity, dataManager);
            throw error instanceof Error ? error : new Error("The report could not be created.");
        }

        // shown straight away; the host hands it back on the next read
        formController.update({ update: current => current.setLinkedReports([...current.linkedReports, link]) });
        controllers.getController<IAuditController>(IAuditController).recordReportCreated(pageId, child.identity);

        return report;
    }

    extractData(form: FormModel<any>): IReportData {
        return form.extractData();
    }

    getArrival({ audit, comments, form, reason, template, variant }: IInitialForm): FormArrival {
        const formId = form.id ?? "";

        return form.getIsNew()
            ? { kind: "started", formId, reason, ...(template ? { template } : {}), ...(variant ? { variant } : {}) }
            : { kind: "loaded", formId, auditRecords: audit?.length ?? 0, comments: comments?.length ?? 0, transitions: form.history.length };
    }

    getBundle(form: FormModel<any>, controllers: IControllerManager): IReportBundle {
        return {
            audit: controllers.getController<IAuditController>(IAuditController).history,
            comments: controllers.getController<IReviewController>(IReviewController).comments,
            data: this.extractData(form),
            exportedAt: Date.now(),
            version: 1
        };
    }

    getOptionContext(controllers: IControllerManager, dataManager?: IReportViewerDataManager<any>): IReportViewerOptionContext {
        return { controllers, dataManager, form: controllers.getFormController().form, role: controllers.role };
    }

    getOptionDependencies(): ReadonlyArray<IControllerToken<IController>> {
        const tokens = new Map<string, IControllerToken<IController>>([[IFormController.key, IFormController]]);

        for (const option of this.options.values()) {
            for (const token of option.dependencies ?? []) {
                tokens.set(token.key, token);
            }
        }

        return [...tokens.values()];
    }

    getOptions(context: IReportViewerOptionContext, overrides?: ReportViewerOptionRuleOverrides): Array<IReportViewerOption> {
        return Array.from(this.options.values()).filter(option => this.shows(option, context, overrides?.[option.id]));
    }

    getSnapshotMatch({ data, takenAt, version }: ISessionSnapshot, form: FormModel<any>, maxAge: number): SnapshotMatch {
        // a saved report has a revision, and a new one never does
        const wasRecord = (data.revision ?? 0) > 0;

        if (version !== 1 || data.name !== form.name || data.version !== form.version || wasRecord === form.getIsNew()) {
            return "other";
        }

        // a new report has a new id every load, so only a record's is compared
        if (!form.getIsNew() && data.id !== form.id) {
            return "other";
        }

        if (Date.now() - takenAt > maxAge) {
            return "expired";
        }

        return (data.revision ?? 0) === (form.revision ?? 0) ? "same" : "stale";
    }

    isOptionShown(id: string, context: IReportViewerOptionContext, overrides?: ReportViewerOptionRuleOverrides): boolean {
        const option = this.options.get(id);
        return !!option && this.shows(option, context, overrides?.[id]);
    }

    async loadForm<TData extends object>(identity: IFormIdentity, dataManager?: IReportViewerDataManager<TData>, reason: ReadReason = "open", template?: string, variant?: string): Promise<IInitialForm> {
        // read first: the record decides which edition a finished report opens on
        const result = await dataManager?.read(reason, template);
        const record = result?.data as IReportData | undefined;
        const catalogItem = await this.resolveEdition(identity, record, result?.status);
        // before it is built, so everything after reads the host's settings
        const configured = await this.applySettings(new catalogItem.ctor({ id: record?.id, revision: record?.revision }), dataManager);
        let form = await configured.form.initialize();
        let migration: IMigrationResult | undefined;

        // the variant shapes the blank before the host's data goes in, so a record naming its own shape still wins
        if (variant) {
            form = await form.applyVariant(variant);
        }

        if (result && record) {
            // brought up to this edition before it is mapped, so the mapper only ever sees its own contract
            migration = await form.migrate(record);
            form = await form.populate({ ...<IPopulateData<IReportData>>result, data: migration.data });

            // restores the record's status and history, and the lock its status carries
            form = this.workflowService.restoreWorkflow(form, result.status, result.workflow);
        }

        // never saved: any numbers it came with (a template, a fixture) aren't its own
        if (form.getIsNew()) {
            form = form.clearAssignedNumbers();
        }

        const store = dataManager?.snapshots;
        const snapshot = await this.readSnapshot(store);
        // a new report is numbered now, unless the user may resume one that already holds its numbers; a number the host can't give leaves its box blank
        const isResumable = !!store && !!snapshot && snapshot !== "unreadable" && this.getSnapshotMatch(snapshot, form, store.maxAge) === "same";
        const assignNumber = dataManager?.assignNumber;

        if (form.getIsNew() && !isResumable && assignNumber) {
            const formIdentity = { name: catalogItem.name, version: catalogItem.version };
            form = await form.assignNumbers(page => assignNumber.call(dataManager, formIdentity, page));
        }

        return { audit: result?.audit, catalogItem, comments: result?.comments, form: form.clean(), migration, reason, skippedSettings: configured.skipped, snapshot, template, variant, Component: catalogItem.component };
    }

    openForm(controllers: IControllerManager, initialForm: IInitialForm): void {
        // what each controller held of the last report goes with it
        controllers.reset();
        // said before the form goes in, which is when the audit records how it arrived
        controllers.setArrival(this.getArrival(initialForm));
        controllers.getFormController().setForm(initialForm.form);
        this.restoreHistory(controllers, initialForm);
        // after the form's arrival, which the audit records as it goes in
        controllers.getController<IAuditController>(IAuditController).recordSettingsSkipped(initialForm.skippedSettings);
    }

    registerOption(option: IReportViewerOption): void {
        if (this.options.has(option.id)) {
            throw new Error(`An option with the id of ${option.id} has already been registered with the report viewer.`);
        }

        this.options.set(option.id, option);
    }

    restoreHistory(controllers: IControllerManager, initialForm: IInitialForm): void {
        const migration = controllers.getController<IMigrationController>(IMigrationController);

        // what was held for the last report goes with it
        controllers.getController<IAuditController>(IAuditController).load(initialForm.audit ?? []);
        // after the history, so the audit lists the edition moves after what came before them
        migration.load(initialForm.migration ?? { data: initialForm.form.extractData(), from: undefined, steps: [] });
        controllers.getController<IReviewController>(IReviewController).load(this.relocateComments(initialForm.comments ?? [], migration));
    }

    async resumeSnapshot(controllers: IControllerManager, snapshot: ISessionSnapshot): Promise<void> {
        const formController = controllers.getFormController();
        const loaded = formController.form;

        // the variant shapes the form before the data goes in, as when it was loaded
        const shaped = snapshot.variant && snapshot.variant !== loaded.getVariant() ? await loaded.applyVariant(snapshot.variant) : loaded;
        const resumed = await shaped.populate({ data: snapshot.data });

        // one change, left dirty, so the unsaved-changes guard still warns
        formController.update({ reason: { kind: "session-restored", takenAt: snapshot.takenAt }, update: () => resumed });
        controllers.restoreSnapshot(snapshot.controllers);

        const target = snapshot.focus && formController.locator.find(snapshot.focus);

        if (target) {
            controllers.getController<INavigationController>(INavigationController).goTo(target);
        }
    }

    async save(controllers: IControllerManager, dataManager?: IReportViewerDataManager<any>): Promise<void> {
        const formController = controllers.getFormController();

        if (!this.canSaveForm(formController.form, dataManager)) {
            throw new Error("The host cannot keep reports.");
        }

        // one write at a time: a save asked for while one is under way shares it
        return controllers.getController<ISaveController>(ISaveController).run(async () => {
            // a report still waiting for a number asks again as it is saved; one the host can't give doesn't stop the save
            await formController.fillNumbers();

            // read now, since the form controller replaces the form on every edit
            const written = formController.form.incrementRevision();
            await this.persist(written, controllers, dataManager);

            // the form as it is now, against what was written, so anything typed while the save was under way still reads unsaved
            formController.update({ update: now => now.incrementRevision().clean(written) });
            // the audit reads the revision off the form it watches, so the saved form goes in first
            controllers.getController<IAuditController>(IAuditController).recordSaved();
        });
    }

    takeSnapshot(controllers: IControllerManager, focusedFieldId?: string): ISessionSnapshot {
        const formController = controllers.getFormController();
        const form = formController.form;

        return {
            controllers: controllers.takeSnapshot(),
            data: this.extractData(form),
            focus: focusedFieldId ? formController.locator.locate(focusedFieldId) : undefined,
            takenAt: Date.now(),
            variant: form.getVariant(),
            version: 1
        };
    }

    async transition(controllers: IControllerManager, id: string, by: IActor, issues: RuleIssueCollection, dataManager?: IReportViewerDataManager<any>): Promise<void> {
        const saving = controllers.getController<ISaveController>(ISaveController);

        // refused rather than shared, since a save under way isn't this move
        if (saving.isSaving) {
            throw new Error("The report is still being saved; try again once it is.");
        }

        return saving.run(async () => {
            const formController = controllers.getFormController();
            // the form controller owns the current model and replaces it on every edit, so it is read now
            let next = this.workflowService.transition(formController.form, id, by, { issues, openComments: controllers.getController<IReviewController>(IReviewController).openCount, role: controllers.role });
            const isSaved = this.canSaveForm(next, dataManager);

            if (isSaved) {
                next = next.incrementRevision();
                await this.persist(next, controllers, dataManager);
            }

            // the audit records the transition as the form is replaced, and then the save that kept it
            formController.update({ update: () => next.clean() });

            if (isSaved) {
                controllers.getController<IAuditController>(IAuditController).recordSaved();
            }
        });
    }

    /** A new report on the child form: where the host starts one, the person's answers over it, then the host's numbers. */
    private async buildReport(child: IChildForm, prefill: IReportPrefill, dataManager: IReportViewerDataManager<any>): Promise<FormModel<any>> {
        const catalogItem = await this.formCatalogService.get(child.identity);
        const start = await child.read?.();
        // what it skips is recorded when it is opened, since every open applies the settings again
        const configured = await this.applySettings(new catalogItem.ctor(), dataManager);
        let report = await configured.form.initialize();

        if (start) {
            report = await report.populate(start);
        }

        // over the template, so this report's answers win; a template's numbers aren't its own
        report = (await report.applyPrefill(
            prefill,
            (listId, option, parentValue) => this.findOption(listId, option, parentValue),
            (listId, violation) => this.findViolation(listId, violation))).clearAssignedNumbers();

        const assignNumber = dataManager.assignNumber;
        return assignNumber ? report.assignNumbers(page => assignNumber.call(dataManager, child.identity, page)) : report;
    }

    /** Lays the host's settings over the form's defaults; a form whose host gives none keeps them. */
    private async applySettings<TForm extends FormModel<any>>(form: TForm, dataManager?: IReportViewerDataManager<any>): Promise<IAppliedFormSettings<TForm>> {
        return form.applySettings(await dataManager?.readFormSettings?.(form) ?? {});
    }

    /** Writes the form to the host, telling the audit when it could not; once it is kept, the report as the user left it is cleared. */
    /** Finds another form's coded answer in one of this form's lists: by its name, since forms' lists don't share codes, then by its code. */
    private async findOption(listId: string, option: IOptionValue, parentValue?: string): Promise<IOptionValue | undefined> {
        return (option.description ? await this.valueListService.findByDescription(listId, option.description, parentValue) : undefined)
            ?? (option.value ? await this.valueListService.findByValueOrDescription(listId, option.value, parentValue) : undefined);
    }

    /** Finds another report's charge in one of this form's violation lists, answering with the list's own fine, points and court appearance; none without a statute. */
    private async findViolation(listId: string, violation: IReportPrefillViolation): Promise<IReportPrefillViolation | undefined> {
        const found = violation.statute ? await this.violationService.findMatch(listId, violation.statute, violation.description) : undefined;

        return found && {
            description: found.description,
            fine: found.fine,
            points: found.points,
            requiresCourtAppearance: found.requiresCourtAppearance,
            statute: found.statute ?? found.code
        };
    }

    private async persist(form: FormModel<any>, controllers: IControllerManager, dataManager?: IReportViewerDataManager<any>): Promise<void> {
        try {
            const data = this.extractData(form);
            const result = dataManager?.writeBundle
                ? await dataManager.writeBundle({ ...this.getBundle(form, controllers), data })
                : await dataManager?.write?.(data);

            if (result?.errors?.length) {
                throw new ReportNotKeptError(result.errors);
            }
        }
        catch (error) {
            controllers.getController<IAuditController>(IAuditController).recordSaveFailed();

            if (error instanceof ReportNotKeptError) {
                await this.replaceNumbersInUse(controllers, error.errors);
            }

            throw error instanceof Error ? error : new Error("The report could not be saved.");
        }

        // saved, so nothing is left to resume; a clear that fails is tried again as the snapshot hook sees the form clean
        await dataManager?.snapshots?.clear().catch(() => undefined);
    }

    /** Reads and opens the report as the user left it; one that can't be opened answers "unreadable", not nothing. */
    private async readSnapshot(store?: ISessionSnapshotStore): Promise<ISessionSnapshot | "unreadable" | undefined> {
        try {
            const text = await store?.read();
            return store && text ? await openJson<ISessionSnapshot>(text, await store.getKey()) : undefined;
        } catch {
            return "unreadable";
        }
    }

    /** Hands back the numbers a report that was never kept was dealt; quietly, since the officer has nothing to do about it. */
    private async releaseNumbers(report: FormModel<any>, identity: Required<IFormIdentity>, dataManager: IReportViewerDataManager<any>): Promise<void> {
        const ordinals = new Map<string, number>();

        for (const page of report.getPages()) {
            const name = page.getDefinition<PageDefinition>().name;
            const pageOrdinal = ordinals.get(name) ?? 0;
            ordinals.set(name, pageOrdinal + 1);

            for (const number of page.getAssignedNumbers()) {
                await dataManager.releaseNumber?.(identity, number, { page: name, pageOrdinal }).catch(() => undefined);
            }
        }
    }

    /** Moves each comment on a field to where that field lives now; one on a field a step dropped, or above field level, stays as it was made, so review names it where it was. */
    private relocateComments(comments: ReadonlyArray<IReviewComment>, migration: IMigrationController): ReadonlyArray<IReviewComment> {
        if (!migration.isMigrated) {
            return comments;
        }

        return comments.map(comment => {
            if (comment.target.level !== "field") {
                return comment;
            }

            const moved = migration.relocate(comment.target);
            return moved ? { ...comment, target: { ...moved, level: "field" } } : comment;
        });
    }

    /** Clears the numbers the host found in use and asks for fresh ones; a box it can't fill is left to the banner. */
    private async replaceNumbersInUse(controllers: IControllerManager, errors: ReadonlyArray<WriteError>): Promise<void> {
        const numbers = errors.flatMap(error => error.kind === "numbers-in-use" ? error.numbers : []);

        if (numbers.length > 0) {
            const formController = controllers.getFormController();

            formController.update({ update: form => form.clearAssignedNumbers(numbers) });
            await formController.fillNumbers();
        }
    }

    /** The edition a report opens on: a finished one stays on the edition it was saved on, anything else opens on the edition asked for. */
    private async resolveEdition(identity: IFormIdentity, record?: IReportData, status?: FormStatus): Promise<IResolvedFormCatalogItem> {
        const asked = await this.formCatalogService.get(identity);

        if (!record?.version || record.version === asked.version || !status) {
            return asked;
        }

        // a status carrying a workflow lock is a filed record, which keeps the edition it was filed on
        const isFinished = !!new asked.ctor().workflow?.locks?.[status];

        return isFinished ? this.formCatalogService.get({ name: identity.name, version: record.version }) : asked;
    }

    /** Applies an option's rules, the host's over its own one key at a time, then its canShow. */
    private shows(option: IReportViewerOption, context: IReportViewerOptionContext, override?: IReportViewerOptionRules): boolean {
        const rules = { ...option.rules, ...override };
        const allows = <T>(list: ReadonlyArray<T> | undefined, value: T): boolean => !list || list.includes(value);

        return rules.enabled !== false
            && allows(rules.formTypes, context.form.type)
            && allows(rules.roles, context.role)
            && allows(rules.statuses, context.form.status)
            && (!option.canShow || option.canShow(context));
    }
}
