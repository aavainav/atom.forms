import { act, createElement, createRef, StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createServices, fake, fakeConfigurator, mount as mountElement, settle, unmountAll } from "@common/testing";
import { ServicesContext } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { useControllerManager, IActor, IControllerManager, IDictationController, IDragAndDropController, IExternalEditorController, ILayoutController, IMigrationResult, ISkippedFormSetting, ISpeechRecognizer, IUserPreferences, FormLayout, FormController, FormMode, FormModel, FormStatus, FormType, PageDefinition, PageModel, ReportRole } from "@forms/core";
import { IAuditController, IAuditDescriptionService, IAuditService, AuditDescriptionService, AuditRecord, AuditService } from "@forms/feature-audit";
import { IReviewComment, IReviewController } from "@forms/feature-review";
import { IViolationSelectorService, ViolationSelectorService, ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { IModalService, INotificationService, ModalService, NotificationService } from "@forms/workbench";
import { IWorkflowService, WorkflowService } from "@forms/workflow";

import { IReportEditorComponent, ReportEditorContents } from "../../src/components/report-editor-contents";
import { ReportProvider } from "../../src/components/report-provider";
import { IPanelController } from "../../src/controllers/panel-controller";
import { ReportEditorModule } from "../../src/module";
import { AssistantService, IAssistantService } from "../../src/services/assistant";
import { ExternalEditorService, IExternalEditor, IExternalEditorService } from "../../src/services/external-editor";
import { IFeatureService, IReportEditorOption, IReportEditorOptionProps, FeatureService } from "../../src/services/feature";
import { IPresetSelectorService, PresetSelectorService } from "../../src/services/preset-selector";
import { IInitialForm, IReportEditorDataManager, IReportEditorService, ReportEditorService } from "../../src/services/report-editor";
import { IReviewService, ReviewService } from "../../src/services/review";
import { DictationService, IDictationService } from "../../src/services/dictation";
import { IValidationService, ValidationService } from "../../src/services/validation";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { cryptoKey } from "../fixtures/crypto-key";
import { dataManagerWith } from "../fixtures/data-manager";
import { PlateNumberMigration } from "../fixtures/edition-forms";
import { fakeForm } from "../fixtures/fake-form";
import { fakeRecognizer } from "../fixtures/fake-recognizer";

const rivera: IActor = { agency: "Riverside Police Department", badgeId: "4471", id: "4471", name: "Sgt. Rivera", rank: "Sergeant" };
const loadedRecord: AuditRecord = { at: 1, form: { id: "form-0", name: "Fake Form", revision: 0, version: "1.0" }, id: "loaded-1", isDiagnostic: false, kind: "saved", role: "author" };
const heldComment: IReviewComment = { at: 1, author: { id: "9", name: "Lt. Osei" }, id: "held-1", isResolved: false, source: "reviewer", target: { level: "form" }, text: "Needs a narrative." };

/** The form the report editor shows: the report editor, the controllers and the audit read only its identity, its mode and what extracting it gives. */
function reportEditorForm(mode: FormMode = "editable", status: FormStatus = "draft", violationListId?: string, revision?: number, type: FormType = "crash"): FormModel<any> {
    return fakeForm({
        mode,
        revision,
        status,
        type,
        violationListId,
        extractData: () => ({ name: "Fake Form", status, type, version: "1.0" }),
        getFieldPlacements: () => new Map(),
        getPages: () => [],
        getPagesFor: () => [],
        setMode: next => reportEditorForm(next, status, violationListId, revision, type)
    });
}

interface IMountOptions {
    readonly audit?: ReadonlyArray<AuditRecord>;
    readonly comments?: ReadonlyArray<IReviewComment>;
    readonly dataManager?: Partial<IReportEditorDataManager<any>>;
    /** Third-party editors the host registered, for the form's external fields. */
    readonly editors?: ReadonlyArray<IExternalEditor>;
    /** Registers the report editor's own options, whose rules decide which panels open. */
    readonly hasBuiltInOptions?: boolean;
    /** Whether the report was saved before, which has the form arrive as loaded rather than started. */
    readonly isSaved?: boolean;
    /** How the record was brought up to the form's edition when it was read. */
    readonly migration?: IMigrationResult;
    /** Renders under `StrictMode`, which in development sets every effect up, cleans it up and sets it up again. */
    readonly isStrict?: boolean;
    /** The layout the host asked for. */
    readonly layout?: FormLayout;
    readonly mode?: FormMode;
    /** How the user stands to the report: an author unless said otherwise. */
    readonly role?: ReportRole;
    /** An option to register, which is rendered when the options bar is shown. */
    readonly option?: IReportEditorOption;
    readonly showOptions?: boolean;
    readonly showStatusBar?: boolean;
    /** The host's settings the form left out as it loaded. */
    readonly skippedSettings?: ReadonlyArray<ISkippedFormSetting>;
    /** Where the report stands, which is what a reviewer's comments depend on: draft when omitted. */
    readonly status?: FormStatus;
    /** What the host registered to hear the officer with, if anything. */
    readonly recognizer?: ISpeechRecognizer;
    /** The kind of report: a crash report unless said otherwise. */
    readonly type?: FormType;
    readonly user?: IActor;
    /** The list of violations the form is written for, as a citation's is. */
    readonly violationListId?: string;
}

/** Mounts the real form component over a fake form, against real services. */
function mount(options: IMountOptions = {}) {
    const { mode = "editable" } = options;
    const featureService = new FeatureService();
    const reportEditorService = new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService());

    if (options.option) {
        featureService.registerOption(options.option);
    }

    const modalService = new ModalService();
    const notificationService = new NotificationService();
    const reviewService = new ReviewService();
    const externalEditorService = new ExternalEditorService(modalService, notificationService);
    options.editors?.forEach(editor => externalEditorService.registerEditor(editor));

    const dictationService = new DictationService();
    if (options.recognizer) {
        dictationService.registerRecognizer(options.recognizer);
    }

    const validationService = new ValidationService();
    const services = createServices(registration => {
        registration.registerInstance(IAssistantService, new AssistantService(validationService));
        registration.registerInstance(IAuditDescriptionService, new AuditDescriptionService());
        registration.registerInstance(IAuditService, new AuditService());
        registration.registerInstance(IDictationService, dictationService);
        registration.registerInstance(IExternalEditorService, externalEditorService);
        registration.registerInstance(IFeatureService, featureService);
        registration.registerInstance(IModalService, modalService);
        registration.registerInstance(INotificationService, notificationService);
        registration.registerInstance(IPresetSelectorService, new PresetSelectorService());
        registration.registerInstance(IReportEditorService, reportEditorService);
        registration.registerInstance(IReviewService, reviewService);
        registration.registerInstance(IValidationService, validationService);
        registration.registerInstance(IViolationSelectorService, new ViolationSelectorService());
        registration.registerInstance(IWorkflowService, new WorkflowService());
    });

    if (options.hasBuiltInOptions) {
        // the options register before configure awaits the host, so they are in place without waiting on it
        void new ReportEditorModule().configure(fakeConfigurator({ services }));
    }

    const ref = createRef<IReportEditorComponent>();
    // the controllers the form was last drawn with, read as a real form reads them
    let drawnWith: IControllerManager | undefined;

    const initialForm = (audit = options.audit, comments = options.comments): IInitialForm => ({
        audit,
        catalogItem: fakeCatalogItem(),
        comments,
        form: reportEditorForm("editable", options.status, options.violationListId, options.isSaved ? 1 : undefined, options.type),
        migration: options.migration,
        reason: "open",
        skippedSettings: options.skippedSettings ?? [],
        Component: () => {
            drawnWith = useControllerManager();
            return createElement("div", { id: "fake-form" });
        }
    });

    const reportEditor = (form: IInitialForm) => {
        // as the report editor nests them: its services, the provider that puts the report in its controllers, then the contents
        const tree = createElement(ServicesContext.Provider, { value: services },
            createElement(ReportProvider, { initialForm: form, mode, role: options.role ?? "author", user: options.user },
                createElement(ReportEditorContents, {
                    ref,
                    dataManager: options.dataManager && dataManagerWith(options.dataManager),
                    initialForm: form,
                    layout: options.layout,
                    mode,
                    showOptions: options.showOptions,
                    showStatusBar: options.showStatusBar,
                    user: options.user
                })));

        // React only sets effects up twice for a StrictMode that is the outermost element
        return options.isStrict ? createElement(StrictMode, undefined, tree) : tree;
    };

    const mounted = mountElement(reportEditor(initialForm()));
    const { container } = mounted;
    const render = (form: IInitialForm): void => mounted.render(reportEditor(form));

    // read as they are asked for, since a different report handed in gets controllers of its own
    return {
        get audit(): IAuditController { return drawnWith!.getController<IAuditController>(IAuditController); },
        container,
        get controllers(): IControllerManager { return drawnWith!; },
        initialForm,
        notificationService,
        ref,
        render,
        get review(): IReviewController { return drawnWith!.getController<IReviewController>(IReviewController); },
        reviewService
    };
}

afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
});

/** Asks a question that opens a modal, inside act since the modal is drawn as it opens, and hands back the answer to come. */
function ask(question: () => Promise<boolean>): Promise<boolean> {
    let answer: Promise<boolean> | undefined;
    act(() => { answer = question(); });

    return answer!;
}

describe("ReportEditorContents", () => {
    it("renders the form it was given", () => {
        expect(mount().container.querySelector("#fake-form")).not.toBeNull();
    });

    describe("the status bar", () => {
        it("runs along the bottom of the report editor unless the host turns it off", () => {
            expect(mount().container.querySelector(".f-status-bar")).not.toBeNull();
            expect(mount({ showStatusBar: false }).container.querySelector(".f-status-bar")).toBeNull();
        });

        /** Its details button is offered where the details option is, which only the report editor's own options register. */
        it("offers the details where the details option is offered", () => {
            expect(mount({ hasBuiltInOptions: true }).container.querySelector("#status-bar-details")).not.toBeNull();
            expect(mount().container.querySelector("#status-bar-details")).toBeNull();
        });

        /** A citation never has comments, and the count opens the review panel, which only a crash report offers. */
        it("counts no comments on a citation, even for a reviewer", () => {
            const { container } = mount({ dataManager: { writeComments: async () => undefined }, hasBuiltInOptions: true, mode: "reviewable", role: "reviewer", type: "citation", user: rivera });

            expect(container.querySelector("#status-bar-review")).toBeNull();
        });

        it("counts a crash report's comments for a reviewer, and for an author once there is one", () => {
            const reviewed = mount({ dataManager: { writeComments: async () => undefined }, hasBuiltInOptions: true, mode: "reviewable", role: "reviewer", user: rivera });
            expect(reviewed.container.querySelector("#status-bar-review")).not.toBeNull();

            const authored = mount({ dataManager: { writeComments: async () => undefined }, hasBuiltInOptions: true, user: rivera });
            expect(authored.container.querySelector("#status-bar-review")).toBeNull();

            act(() => authored.review.load([heldComment]));
            expect(authored.container.querySelector("#status-bar-review")).not.toBeNull();
        });
    });

    describe("the layout", () => {
        it("lays the report out as the host asked, on paper when it did not say", () => {
            expect(mount({ layout: "wizard" }).controllers.getController<ILayoutController>(ILayoutController).layout).toBe("wizard");
            expect(mount().controllers.getController<ILayoutController>(ILayoutController).layout).toBe("paper");
        });

        it("keeps a report under review on paper", () => {
            expect(mount({ layout: "wizard", mode: "reviewable", status: "inReview" }).controllers.getController<ILayoutController>(ILayoutController).layout).toBe("paper");
        });

        /** A violation is added by picking it, which the form's own service lays onto its charge pages. */
        it("opens the violations panel for a wizard list's Add, on a form with a violation list", async () => {
            const { controllers } = mount({ hasBuiltInOptions: true, violationListId: "sc-s438:violation" });
            const addEntry = controllers.getController<ILayoutController>(ILayoutController).addEntry!;

            act(() => addEntry.add({ instances: [], kind: "list", pageDefinition: fake<PageDefinition>(PageDefinition), title: "Violation" }));

            expect(controllers.getController<IPanelController>(IPanelController).open).toBe("violations");
            // closed again before its contents arrive, since they need a violation binding this fake form has not got
            act(() => controllers.getController<IPanelController>(IPanelController).close());
            // they load lazily, and that finishes here, inside act, though the panel has closed
            await act(async () => { await import("@forms/feature-violations"); });
        });

        it("closes that Add once the citation is no longer a draft, as the panel only opens on one", () => {
            const step = { instances: [], kind: "list" as const, pageDefinition: fake<PageDefinition>(PageDefinition), title: "Violation" };

            expect(mount({ violationListId: "sc-s438:violation" }).controllers.getController<ILayoutController>(ILayoutController).addEntry!.getDisabledReason(step)).toBeUndefined();
            expect(mount({ status: "issued", violationListId: "sc-s438:violation" }).controllers.getController<ILayoutController>(ILayoutController).addEntry!.getDisabledReason(step)).toBe("Violations can only be added while the citation is a draft");
        });

        it("leaves Add to the wizard on a form with no violation list", () => {
            expect(mount().controllers.getController<ILayoutController>(ILayoutController).addEntry).toBeUndefined();
        });
    });

    describe("a report brought up to the current form", () => {
        /** Mounts with the notifications the form gives as it opens caught, since they go out before a test could listen. */
        function mountWatched(migration?: IMigrationResult, isStrict = false) {
            const showNotification = vi.spyOn(NotificationService.prototype, "showNotification");

            mount({ isSaved: true, isStrict, migration });

            return showNotification.mock.calls.map(([notification]) => notification);
        }

        it("tells the officer it was moved, and what changed", () => {
            const notifications = mountWatched({ data: { name: "Fake Form", status: "draft", type: "none", version: "2026-10" }, from: "2024-07", steps: [new PlateNumberMigration()] });

            expect(notifications).toEqual([{ type: "info", message: "This report was moved to the current form. Plate was renamed Plate Number. Plate State was removed." }]);
        });

        /** StrictMode sets every effect up twice in development, as the sandbox runs it. */
        it("tells the officer once, even when its effects are set up twice", () => {
            const migrated: IMigrationResult = { data: { name: "Fake Form", status: "draft", type: "none", version: "2026-10" }, from: "2024-07", steps: [new PlateNumberMigration()] };

            expect(mountWatched(migrated, true)).toHaveLength(1);
        });

        it("says nothing of a report that was already on the current form", () => {
            expect(mountWatched({ data: { name: "Fake Form", status: "draft", type: "none", version: "1.0" }, from: "1.0", steps: [] })).toEqual([]);
        });
    });

    describe("what the host held", () => {
        it("loads the audit history and the comments onto the controllers, the history ahead of what is raised now", () => {
            const { audit, review } = mount({ audit: [loadedRecord], comments: [heldComment], isSaved: true });

            expect(audit.history[0]).toBe(loadedRecord);
            expect(audit.history.map(record => record.kind)).toEqual(["saved", "form-loaded"]);
            expect(review.comments).toEqual([heldComment]);
        });

        it("says the form was loaded, with what came with the record", () => {
            const { audit } = mount({ audit: [loadedRecord], comments: [heldComment], isSaved: true });

            expect(audit.session[0]).toMatchObject({ kind: "form-loaded", auditRecords: 1, comments: 1, transitions: 0 });
        });

        it("says the form was started when the host had no record", () => {
            const { audit } = mount();

            expect(audit.session[0]).toMatchObject({ kind: "form-started", reason: "open" });
        });

        it("records each of the host's settings the form left out, for troubleshooting, after it says how the form arrived", () => {
            const { audit } = mount({ skippedSettings: [{ key: "lockAdditionalPages", reason: "unknown" }, { key: "madeUp", reason: "unknown" }] });

            expect(audit.session.map(record => record.kind)).toEqual(["form-started", "setting-skipped", "setting-skipped"]);
            expect(audit.session[1]).toMatchObject({ isDiagnostic: true, key: "lockAdditionalPages", reason: "unknown" });
            expect(audit.session[2]).toMatchObject({ key: "madeUp" });
        });

        /** StrictMode sets every effect up twice in development, as the sandbox runs it. */
        it("records the settings it left out once, even when its effects are set up twice", () => {
            const { audit } = mount({ isStrict: true, skippedSettings: [{ key: "lockAdditionalPages", reason: "invalid" }] });

            expect(audit.session.filter(record => record.kind === "setting-skipped")).toHaveLength(1);
        });

        it("loads what a different form brings when it is handed one", () => {
            const mounted = mount({ isSaved: true });

            mounted.render(mounted.initialForm([loadedRecord], [heldComment]));

            expect(mounted.audit.history.map(record => record.kind)).toEqual(["saved", "form-loaded"]);
            expect(mounted.review.comments).toEqual([heldComment]);
        });

        it("does not update what is already mounted while it renders, when it is handed a different form", () => {
            const { initialForm, render } = mount({ audit: [loadedRecord], comments: [heldComment] });
            const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

            render(initialForm([], []));

            expect(error.mock.calls.map(([message]) => String(message))).not.toContainEqual(expect.stringContaining("Cannot update a component"));
        });

        it("does not write back the comments or the history it loaded", async () => {
            const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
            const writeComments = vi.fn(async () => undefined);

            mount({ audit: [loadedRecord], comments: [heldComment], dataManager: { writeAudit, writeComments }, mode: "reviewable", status: "inReview", user: rivera });
            await settle();

            expect(writeComments).not.toHaveBeenCalled();
            expect(writeAudit.mock.calls.flatMap(call => call[0].map(record => record.id))).not.toContain("loaded-1");
        });

        it("hands the host the close when the report editor goes, which is raised as it goes", async () => {
            const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
            mount({ dataManager: { writeAudit } });
            await settle();

            unmountAll();
            await Promise.resolve();

            expect(writeAudit.mock.calls.flatMap(call => call[0].map(record => record.kind))).toEqual(["form-started", "form-closed"]);
        });

        it("hands the host the close when the page is put away", async () => {
            const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
            mount({ dataManager: { writeAudit } });
            await settle();

            window.dispatchEvent(new Event("pagehide"));
            await settle();

            expect(writeAudit.mock.calls.flatMap(call => call[0].map(record => record.kind))).toEqual(["form-started", "form-closed"]);
        });

        it("hands the host the opening again when the browser restores the page from its cache, and what happens after", async () => {
            const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
            const { audit } = mount({ dataManager: { writeAudit } });
            await settle();

            window.dispatchEvent(new Event("pagehide"));
            await settle();
            window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
            await settle();
            await act(async () => { audit.recordSaved(); });

            expect(writeAudit.mock.calls.flatMap(call => call[0].map(record => record.kind))).toEqual(["form-started", "form-closed", "form-restored", "saved"]);
        });

        /** The sandbox renders under StrictMode, where the report editor is set up, cleaned up and set up again at once. */
        it("hands the host no close for the remount React's StrictMode does in development, and each record once", async () => {
            const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
            const { audit } = mount({ dataManager: { writeAudit }, isStrict: true });
            await settle();

            await act(async () => { audit.recordSaved(); });

            expect(writeAudit.mock.calls.flatMap(call => call[0].map(record => record.kind))).toEqual(["form-started", "saved"]);
        });

        it("hands the host the close under StrictMode when the report editor really goes", async () => {
            const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
            mount({ dataManager: { writeAudit }, isStrict: true });
            await settle();

            unmountAll();
            await Promise.resolve();

            expect(writeAudit.mock.calls.flatMap(call => call[0].map(record => record.kind))).toEqual(["form-started", "form-closed"]);
        });
    });

    describe("dictation", () => {
        it("hands the host's recognizer to the report, and takes it back when the report editor goes", () => {
            const { controllers } = mount({ recognizer: fakeRecognizer().recognizer });

            expect(controllers.getController<IDictationController>(IDictationController).canDictate).toBe(true);

            unmountAll();

            expect(controllers.getController<IDictationController>(IDictationController).canDictate).toBe(false);
        });

        it("offers dictation's help where dictation is offered, once the recognizer is handed over", () => {
            const { container, controllers } = mount({ hasBuiltInOptions: true, recognizer: fakeRecognizer().recognizer });
            const help = container.querySelector<HTMLButtonElement>("#status-bar-dictation-help");

            expect(help).not.toBeNull();

            act(() => help!.click());
            expect(controllers.getController<IPanelController>(IPanelController).open).toBe("dictation");

            act(() => controllers.getController<IPanelController>(IPanelController).close());
            expect(mount({ hasBuiltInOptions: true }).container.querySelector("#status-bar-dictation-help")).toBeNull();
        });

        it("has nothing to dictate with when the host registered no recognizer", () => {
            expect(mount().controllers.getController<IDictationController>(IDictationController).canDictate).toBe(false);
        });
    });

    describe("the toolbar", () => {
        it("pins the toolbar and the notifications together at the top, the notifications hung below the bar", () => {
            const top = mount().container.querySelector(".f-report-editor__top")!;

            expect(Array.from(top.children).map(child => child.className)).toEqual(["f-toolbar", "f-report-editor__notifications"]);
        });

        it("holds the options above the form", () => {
            const { container } = mount({ option: probe([]), showOptions: true });
            const toolbar = container.querySelector(".f-toolbar")!;

            expect(toolbar.querySelector("#probe")).not.toBeNull();
            expect(toolbar.compareDocumentPosition(container.querySelector("#fake-form")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        });

        /** An option that shows the props it was rendered with. */
        function probe(seen: Array<IReportEditorOptionProps>): IReportEditorOption {
            return { Component: props => { seen.push(props); return createElement("span", { id: "probe" }); }, group: "report", id: "probe", title: "Probe" };
        }

        it("hands the user to each option, for the ones that act in their name", () => {
            const seen: Array<IReportEditorOptionProps> = [];

            mount({ option: probe(seen), showOptions: true, user: rivera });

            expect(seen.at(-1)!.user).toEqual(rivera);
        });

        it("hands them no user when the host said none", () => {
            const seen: Array<IReportEditorOptionProps> = [];

            mount({ option: probe(seen), showOptions: true });

            expect(seen.at(-1)!.user).toBeUndefined();
        });

        it("is not rendered unless it is asked for", () => {
            expect(mount({ option: probe([]), user: rivera }).container.querySelector("#probe")).toBeNull();
        });
    });

    describe("the user", () => {
        it("attributes the records the form raises to them", () => {
            const { audit } = mount({ user: rivera });

            // the status bar shows when the report was saved, so saving updates it
            act(() => { audit.recordSaved(); });

            expect(audit.session.at(-1)!.by).toEqual(rivera);
        });

        it("attributes the form being opened to them, since they are known before it loads", () => {
            const { audit } = mount({ user: rivera });

            expect(audit.session[0]).toMatchObject({ kind: "form-started", by: rivera });
        });

        it("attributes the comments a reviewer makes to the whole of them", () => {
            const { review } = mount({ mode: "reviewable", status: "inReview", user: rivera });
            let comment!: IReviewComment;

            // the layer draws the comments, so adding one updates it
            act(() => { comment = review.add({ level: "form" }, "Wrong date."); });

            expect(comment.author).toEqual(rivera);
        });

        it("lets a reviewer comment once there is a user, and not before", () => {
            expect(mount({ mode: "reviewable", status: "inReview", user: rivera }).review.canComment).toBe(true);
            expect(mount({ mode: "reviewable", status: "inReview" }).review.canComment).toBe(false);
        });

        it("lets a reviewer comment only while the report is in review", () => {
            expect(mount({ mode: "reviewable", status: "draft", user: rivera }).review.canComment).toBe(false);
            expect(mount({ mode: "reviewable", status: "rejected", user: rivera }).review.canComment).toBe(false);
        });
    });

    describe("preferences", () => {
        const favorites: IUserPreferences = { violationFavorites: { "sc-s438:violation": ["56-05-2930(A)"] } };
        const updated: IUserPreferences = { violationFavorites: { "sc-s438:violation": ["56-05-1520(G)(4)"] } };

        /** A host's store, holding what it is given. */
        function store(held?: IUserPreferences) {
            return { read: vi.fn(async () => held), write: vi.fn(async (_preferences: IUserPreferences) => undefined) };
        }

        it("starts empty without a store, and keeps a change for as long as the report is open", async () => {
            const { controllers } = mount({ user: rivera });
            await settle();

            expect(controllers.preferences).toEqual({ violationFavorites: {} });

            act(() => controllers.setPreferences(updated));

            expect(controllers.preferences).toEqual(updated);
        });

        it("loads what the host's store holds", async () => {
            const { controllers } = mount({ dataManager: { preferences: store(favorites) }, user: rivera });
            await settle();

            expect(controllers.preferences).toEqual(favorites);
        });

        it("starts empty when the host's store holds nothing yet", async () => {
            const { controllers } = mount({ dataManager: { preferences: store() }, user: rivera });
            await settle();

            expect(controllers.preferences).toEqual({ violationFavorites: {} });
        });

        it("writes a change through the host's store, all of the preferences each time", async () => {
            const preferences = store(favorites);
            const { controllers } = mount({ dataManager: { preferences }, user: rivera });
            await settle();

            act(() => controllers.setPreferences(updated));

            expect(preferences.write).toHaveBeenCalledWith(updated);
        });

        it("does not write back what it has just read", async () => {
            const preferences = store(favorites);
            mount({ dataManager: { preferences }, user: rivera });
            await settle();

            expect(preferences.write).not.toHaveBeenCalled();
        });

        it("starts empty and says so when the store cannot read", async () => {
            const preferences = { read: vi.fn(async (): Promise<IUserPreferences | undefined> => { throw new Error("offline"); }), write: vi.fn(async () => undefined) };
            const { controllers, notificationService } = mount({ dataManager: { preferences }, user: rivera });
            const showNotification = vi.spyOn(notificationService, "showNotification");
            await settle();

            expect(controllers.preferences).toEqual({ violationFavorites: {} });
            expect(showNotification).toHaveBeenCalledWith(expect.objectContaining({ message: "Your preferences could not be loaded.", type: "danger" }));
        });

        it("says so when the store cannot write", async () => {
            const preferences = { read: vi.fn(async () => favorites), write: vi.fn(async (): Promise<void> => { throw new Error("offline"); }) };
            const { controllers, notificationService } = mount({ dataManager: { preferences }, user: rivera });
            await settle();
            const showNotification = vi.spyOn(notificationService, "showNotification");

            act(() => controllers.setPreferences(updated));
            await settle();

            expect(showNotification).toHaveBeenCalledWith(expect.objectContaining({ message: "Your preferences could not be saved.", type: "danger" }));
        });

        it("writes nothing to browser storage", async () => {
            const { controllers } = mount({ user: rivera });
            await settle();

            act(() => controllers.setPreferences(updated));
            await settle();

            expect(localStorage.length).toBe(0);
            expect(sessionStorage.length).toBe(0);
        });

        it("raises onPreferencesChanged for a later change", async () => {
            const { controllers, ref } = mount({ dataManager: { preferences: store(favorites) }, user: rivera });
            await settle();

            const raised: Array<IUserPreferences> = [];
            ref.current!.onPreferencesChanged(preferences => raised.push(preferences));

            act(() => controllers.setPreferences(updated));

            expect(raised).toEqual([updated]);
        });
    });

    describe("discarding changes", () => {
        it("has the host forget the report as it was left, through the handle", async () => {
            const snapshots = { maxAge: Infinity, clear: vi.fn(async () => undefined), getKey: vi.fn(async () => cryptoKey), read: vi.fn(async () => undefined), write: vi.fn(async (_text: string) => undefined) };
            const { ref } = mount({ dataManager: { snapshots } });
            await settle();

            await act(async () => { await ref.current!.discardChanges(); });

            expect(snapshots.clear).toHaveBeenCalledTimes(1);
        });
    });

    describe("saving through the handle", () => {
        it("saves as the Save button does, through the service, with the form's controllers and data manager", async () => {
            const save = vi.spyOn(ReportEditorService.prototype, "save").mockResolvedValue(undefined);
            const dataManager = dataManagerWith({ write: vi.fn(async () => undefined) });
            const { controllers, ref } = mount({ dataManager });

            await act(async () => { await ref.current!.save(); });

            expect(save).toHaveBeenCalledWith(controllers, dataManager);
        });

        it("rejects, as the service does, when the report cannot be saved", async () => {
            const { ref } = mount();

            await expect(ref.current!.save()).rejects.toThrow("The host cannot keep reports.");
        });
    });

    describe("saving what is raised", () => {
        it("hands the audit records to the data manager as they are raised", async () => {
            const writeAudit = vi.fn(async (_records: ReadonlyArray<AuditRecord>) => undefined);
            const { audit } = mount({ dataManager: { writeAudit } });

            await act(async () => { audit.recordSaved(); });

            expect(writeAudit.mock.calls.flatMap(call => call[0].map(record => record.kind))).toEqual(["form-started", "saved"]);
        });

        it("hands the comments to the data manager as they change", async () => {
            const writeComments = vi.fn(async () => undefined);
            const { review } = mount({ dataManager: { writeComments }, mode: "reviewable", status: "inReview", user: rivera });

            await act(async () => { review.add({ level: "form" }, "Wrong date."); });

            expect(writeComments).toHaveBeenCalledWith(review.comments);
        });
    });

    /** Such as a page that couldn't be added, which the form's own buttons report through the manager. */
    it("says whatever the form couldn't do for the user", () => {
        const showNotification = vi.spyOn(NotificationService.prototype, "showNotification");
        const { controllers } = mount();

        act(() => controllers.reportError("These pages are locked"));

        expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "These pages are locked" });
    });

    describe("the numbers the host gives", () => {
        const page = { page: "charge", pageOrdinal: 1 };

        /** Mounts the report editor over the host's numbering, answering with what it installs on the form controller. */
        function policies(dataManager: Partial<IReportEditorDataManager<any>>) {
            const setAssignNumber = vi.spyOn(FormController.prototype, "setAssignNumber");
            const setReleaseNumber = vi.spyOn(FormController.prototype, "setReleaseNumber");
            const showNotification = vi.spyOn(NotificationService.prototype, "showNotification");
            mount({ dataManager: { read: async () => undefined, ...dataManager } });

            return {
                assign: setAssignNumber.mock.calls.find(call => call[0])?.[0],
                release: setReleaseNumber.mock.calls.find(call => call[0])?.[0],
                setAssignNumber,
                setReleaseNumber,
                showNotification
            };
        }

        it("asks the host for an added page's number, naming the form", async () => {
            const assignNumber = vi.fn(async () => "T-42");
            const { assign } = policies({ assignNumber });

            await expect(assign!(page)).resolves.toBe("T-42");
            expect(assignNumber).toHaveBeenCalledWith({ name: "Fake Form", version: "1.0" }, page);
        });

        /** The form leaves the box blank and says so, so the officer is told once. */
        it("passes the host's refusal through, saying nothing itself", async () => {
            const { assign, showNotification } = policies({ assignNumber: async () => { throw new Error("offline"); } });

            await expect(act(async () => { await assign!(page); })).rejects.toThrow("offline");
            expect(showNotification).not.toHaveBeenCalled();
        });

        it("tells the host a removed page's number, naming the form, and says so when it couldn't", async () => {
            const releaseNumber = vi.fn(async () => { throw new Error("offline"); });
            const { release, showNotification } = policies({ releaseNumber });

            await act(async () => { await release!("T-42", page); });

            expect(releaseNumber).toHaveBeenCalledWith({ name: "Fake Form", version: "1.0" }, "T-42", page);
            expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "Number T-42 could not be released." });
        });

        it("installs neither for a host that deals no numbers", () => {
            const { assign, release } = policies({});

            expect([assign, release]).toEqual([undefined, undefined]);
        });

        it("takes both away when the report editor goes", () => {
            const { setAssignNumber, setReleaseNumber } = policies({ assignNumber: async () => "T-42", releaseNumber: async () => undefined });

            act(() => unmountAll());

            expect(setAssignNumber).toHaveBeenLastCalledWith(undefined);
            expect(setReleaseNumber).toHaveBeenLastCalledWith(undefined);
        });
    });

    describe("deleting a page", () => {
        /** Stands in for a page: the confirmation reads only its definition's title. */
        const pageTitled = (title: string): PageModel => fake<PageModel>(PageModel, { definition: fake<PageDefinition>(PageDefinition, { title }) });

        /** Mounts the report editor, answering with the confirmation it installs on the form controller. */
        function confirmation() {
            const setConfirmDeletePage = vi.spyOn(FormController.prototype, "setConfirmDeletePage");
            mount();
            return setConfirmDeletePage.mock.calls.find(call => call[0])![0]!;
        }

        it("asks about the page alone when nothing goes with it", async () => {
            const showConfirmModal = vi.spyOn(ModalService.prototype, "showConfirmModal");

            const confirm = confirmation();
            const answer = ask(() => confirm(pageTitled("Citation Page"), []));
            const options = showConfirmModal.mock.lastCall![0];
            await act(async () => { await options.onConfirm(); });

            expect(options.message).toBe("Are you sure you want to delete this page?");
            await expect(answer).resolves.toBe(true);
        });

        it("names the page linked to it, which goes too", async () => {
            const showConfirmModal = vi.spyOn(ModalService.prototype, "showConfirmModal");

            const confirm = confirmation();
            const answer = ask(() => confirm(pageTitled("Unit Page"), [pageTitled("Person Page")]));
            const options = showConfirmModal.mock.lastCall![0];
            await act(async () => { await options.onCancel(); });

            expect(options).toMatchObject({ message: "This Unit Page and its Person Page will both be deleted.", title: "Delete 2 pages?" });
            await expect(answer).resolves.toBe(false);
        });
    });

    describe("third-party editors", () => {
        const easyStreetDraw: IExternalEditor = { kind: "diagram", title: "Easy Street Draw", vendor: "easy-street-draw", mount: vi.fn() };

        it("lets the form's external fields open the editors the host registered", () => {
            const { controllers } = mount({ editors: [easyStreetDraw] });
            const externalEditor = controllers.getController<IExternalEditorController>(IExternalEditorController);

            expect(externalEditor.canEdit("diagram")).toBe(true);
            expect(externalEditor.editors).toEqual([easyStreetDraw]);
        });

        it("leaves external fields showing their picture only when the host registered none", () => {
            const { controllers } = mount();

            expect(controllers.getController<IExternalEditorController>(IExternalEditorController).canEdit("diagram")).toBe(false);
        });

        it("stops opening them once it is gone", () => {
            const { controllers } = mount({ editors: [easyStreetDraw] });

            unmountAll();

            expect(controllers.getController<IExternalEditorController>(IExternalEditorController).canEdit("diagram")).toBe(false);
        });
    });

    describe("replacing a record by a drop", () => {
        it("asks first, naming whom it would replace and with whom, and answers as the officer does", async () => {
            const showConfirmModal = vi.spyOn(ModalService.prototype, "showConfirmModal");
            const { controllers } = mount();

            const answer = ask(() => controllers.getController<IDragAndDropController>(IDragAndDropController).confirmReplace({ current: "James Whitfield", next: "Dana Price", type: "person" }));
            const options = showConfirmModal.mock.lastCall![0];
            await act(async () => { await options.onConfirm(); });

            expect(options).toMatchObject({ message: "Replace James Whitfield with Dana Price?", title: "Replace the person?" });
            await expect(answer).resolves.toBe(true);
        });

        it("asks about the record already there when it cannot name both", async () => {
            const showConfirmModal = vi.spyOn(ModalService.prototype, "showConfirmModal");
            const { controllers } = mount();

            const answer = ask(() => controllers.getController<IDragAndDropController>(IDragAndDropController).confirmReplace({ next: "2021 Toyota Camry", type: "vehicle" }));
            const options = showConfirmModal.mock.lastCall![0];
            await act(async () => { await options.onCancel(); });

            expect(options.message).toBe("Replace the vehicle already here?");
            await expect(answer).resolves.toBe(false);
        });

        it("stops asking once it is gone", async () => {
            const showConfirmModal = vi.spyOn(ModalService.prototype, "showConfirmModal");
            const { controllers } = mount();

            unmountAll();

            await expect(controllers.getController<IDragAndDropController>(IDragAndDropController).confirmReplace({ type: "person" })).resolves.toBe(true);
            expect(showConfirmModal).not.toHaveBeenCalled();
        });
    });

    describe("the review panel", () => {
        /** Asks for the review panel, as its option does, and answers whether it opened. */
        const opens = (options: IMountOptions = {}): boolean => {
            const { container, reviewService } = mount({ hasBuiltInOptions: true, role: "reviewer", ...options });

            act(() => reviewService.togglePanel());

            // the panel first, then its heading: a test mounting twice puts two panels with this id in the document
            return container.querySelector("#report-editor-panel__offcanvas")?.querySelector("h5")?.textContent === "Review";
        };

        it("opens for a reviewable form", () => {
            expect(opens({ mode: "reviewable" })).toBe(true);
        });

        it("opens for an editable form only when the host can keep comments", () => {
            expect(opens()).toBe(false);
            expect(opens({ dataManager: { writeComments: async () => undefined } })).toBe(true);
        });

        it("never opens for a viewable form", () => {
            expect(opens({ dataManager: { writeComments: async () => undefined }, mode: "viewable" })).toBe(false);
        });
    });

    describe("a new form swapped in after it was mounted", () => {
        /** A different form, as the New form option swaps one in: it has an id of its own. */
        const startedForm = (): FormModel<any> => Object.assign(reportEditorForm(), { id: "form-2" });

        it("stays when the report editor renders again with the form it began with, as it does whenever its host does", () => {
            const mounted = mount();
            const original = mounted.initialForm();
            const started = startedForm();
            mounted.render(original);

            act(() => mounted.controllers.getFormController().setForm(started));
            mounted.render(original);

            expect(mounted.controllers.getFormController().form).toBe(started);
        });

        it("stays when the report editor renders again with a different data manager, as a host that re-reads its url does", () => {
            const mounted = mount({ dataManager: { read: async () => undefined } });
            const original = mounted.initialForm();
            const started = startedForm();
            mounted.render(original);

            act(() => mounted.controllers.getFormController().setForm(started));
            mounted.render(original);

            expect(mounted.controllers.getFormController().form.id).toBe("form-2");
        });

        it("is replaced when the report editor is handed a different form of its own, since that is a form the host asked for", () => {
            const mounted = mount();
            mounted.render(mounted.initialForm());
            act(() => mounted.controllers.getFormController().setForm(startedForm()));
            const handed = { ...mounted.initialForm(), form: Object.assign(reportEditorForm(), { id: "form-3" }) };

            mounted.render(handed);

            expect(mounted.controllers.getFormController().form).toBe(handed.form);
        });
    });

    describe("getBundle", () => {
        it("gathers the data, the audit history and the comments the form holds", () => {
            const { audit, ref, review } = mount({ audit: [loadedRecord], comments: [heldComment] });

            const bundle = ref.current!.getBundle();

            expect(bundle.version).toBe(1);
            expect(bundle.data).toEqual({ name: "Fake Form", status: "draft", type: "crash", version: "1.0" });
            expect(bundle.audit).toBe(audit.history);
            expect(bundle.comments).toBe(review.comments);
        });
    });
});
