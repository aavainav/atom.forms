import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, Ref } from "react";
import { useService, ServicesContext } from "@common/react";
import { EventEmitter, IEvent } from "@common/event-emitter";
import {
    emptyPreferences,
    useControllerManager,
    useControllers,
    useFormController,
    IActor,
    IControllerManager,
    IDictationController,
    IDragAndDropController,
    IExternalEditorController,
    ILayoutController,
    IMigrationController,
    IReplaceRecord,
    IReportData,
    IRuleIssue,
    IUserPreferences,
    ConfirmPageDelete,
    ReportRole,
    ControllerManager,
    ControllerManagerContext,
    FormLayout,
    FormMode,
    FToolbar,
    PageDefinition
} from "@forms/core";
import { useAuditRecorder, IAuditController } from "@forms/feature-audit";

import { ModalManager } from "./modal";
import { NotificationManager } from "./notification";
import { NumbersBanner } from "./numbers-banner";
import { PanelManager } from "./panel";
import { ReportEditorOptions } from "./report-editor-options";
import { ReviewManager } from "./review";
import { StatusBar } from "./status-bar";
import { WorkflowActions } from "./workflow";
import { IPanelController } from "../controllers";
import { useAuditWriter, useSessionSnapshots } from "../hooks";
import { IReportEditorSetup } from "../setup";
import { IDictationService, IExternalEditorService, IFeatureService, IInitialForm, IModalService, INotificationService, IReportBundle, IReportEditorDataManager, IReportEditorService, IReviewService, IValidationService, ReportEditorOptionRuleOverrides } from "../services";

/** What a host can reach through a ref on `ReportEditor`/`ReportEditorWorkbench`; every member but `discardChanges` and `save` is a pure read. */
export interface IReportEditorComponent {
    /** Gets whether the form can currently be saved, which it can once it carries a mapper and the data manager can write. */
    canSave(): boolean;
    /** Forgets the report as the user left it, for a host whose user chose to discard their changes; nothing more of it is kept while it is shown. */
    discardChanges(): Promise<void>;
    /** Extracts the form's current data through its own mapper, without persisting any of it. */
    extractData(): IReportData;
    /** Gathers everything held about the report -- its data, the audit history and the review comments -- into one object, without persisting any of it. */
    getBundle(): IReportBundle;
    /** Whether the form's data differs from what it held the last time it was loaded or saved. */
    getIsDirty(): boolean;
    /** Saves the report as the Save button does: a revision on, audited, and the report as the user left it cleared. Rejects, leaving the report as it was, if it cannot be saved. */
    save(): Promise<void>;
    /** Runs the form's validation rules and returns the issues found, without changing anything the user sees. */
    validate(): ReadonlyArray<IRuleIssue>;

    /** Raised whenever a feature changes the user's preferences, and once on load; the host keeps them through `dataManager.preferences`. */
    readonly onPreferencesChanged: IEvent<IUserPreferences>;
}

interface IReportEditorWorkbenchProps {
    /** The controllers to use for the form; when omitted a set is created and owned here. Supply this when something rendered outside the form, such as a panel of draggable items, needs the same controllers. */
    readonly controllers?: IControllerManager;
    /** Where the form's data goes when it is saved. Without one the save option is not offered. */
    readonly dataManager?: IReportEditorDataManager<any>;
    /** Describes a form resolved from the form catalog and ready to render. */
    readonly initialForm: IInitialForm;
    /** How the form is laid out; paper when omitted, and always in review. */
    readonly layout?: FormLayout;
    /** The mode with which the form is being viewed in. */
    readonly mode: FormMode;
    /** The host's changes to the report editor's own rules for its options, by option id -- e.g. { "report-data": { enabled: true } }. */
    readonly optionRules?: ReportEditorOptionRuleOverrides;
    /** Reaches the report shown: save, discard, whether it has changes. */
    readonly ref?: Ref<IReportEditorComponent>;
    /** How the user stands to the report: what they are offered, and what their records say they acted as. */
    readonly role: ReportRole;
    /** The report editor as `setupReportEditor` set it up, whose services everything inside is given. */
    readonly setup: IReportEditorSetup;
    /** Whether the options bar is rendered beneath the form. */
    readonly showOptions?: boolean;
    /** Whether the status bar runs along the bottom of the report editor; on unless turned off. */
    readonly showStatusBar?: boolean;
    /** Who is using the report: the audit records and the review comments are attributed to them. A reviewable form without one shows its comments but cannot add any. */
    readonly user?: IActor;
}

/** Renders a loaded form with the controllers provided above it. */
function ReportEditorContents({ dataManager, initialForm, layout, mode, optionRules, ref, role, showOptions, showStatusBar, user }: Omit<IReportEditorWorkbenchProps, "controllers" | "setup">): React.JSX.Element {
    const formControllers = useControllerManager();

    const dictationService = useService<IDictationService>(IDictationService);
    const externalEditorService = useService<IExternalEditorService>(IExternalEditorService);
    const featureService = useService<IFeatureService>(IFeatureService);
    const modalService = useService<IModalService>(IModalService);
    const notificationService = useService<INotificationService>(INotificationService);
    const reportEditorService = useService<IReportEditorService>(IReportEditorService);
    const reviewService = useService<IReviewService>(IReviewService);
    const validationService = useService<IValidationService>(IValidationService);

    const initialState = useMemo(() => mode === "editable" ? initialForm.form : initialForm.form.setMode(mode), [initialForm, mode]);

    // set before the form loads, since the audit records the form being opened as it is loaded -- by whom, and as what
    formControllers.setUser(user);
    formControllers.setRole(role);
    // and how it arrived, which the audit says of it in place of a plain opening
    formControllers.setArrival(reportEditorService.getArrival(initialForm));

    const controller = useFormController(formControllers, initialState);

    // read through the controllers once the form is loaded, so the help shows once the recognizer is handed over, which is after the first render
    const isDictationOffered = useControllers<boolean>(featureService.getOptionDependencies(),
        current => featureService.isOptionShown("dictation", featureService.getOptionContext(current, dataManager), optionRules));

    // offered where the review panel is, since the count opens it: crash reports only, and to an author once there is a comment
    const isReviewOffered = useControllers<boolean>(featureService.getOptionDependencies(),
        current => featureService.isOptionShown("review", featureService.getOptionContext(current, dataManager), optionRules));

    const preferencesChanged = useMemo(() => new EventEmitter<IUserPreferences>("report-editor-workbench:preferences-changed"), []);

    // the settings the form left out are recorded once for each report it is handed, as the migration is told
    const toldOfSettings = useRef<IInitialForm>(undefined);

    // the host's history goes in before paint and before any writer subscribes, once per form
    useLayoutEffect(() => {
        reportEditorService.restoreHistory(formControllers, initialForm);

        if (toldOfSettings.current !== initialForm) {
            toldOfSettings.current = initialForm;
            formControllers.getController<IAuditController>(IAuditController).recordSettingsSkipped(initialForm.skippedSettings);
        }
    }, [formControllers, initialForm, reportEditorService]);

    // a report brought up to the current form says so, and what changed, once for each report it is handed
    const toldOfMigration = useRef<IInitialForm>(undefined);

    // an ordinary effect, since the notification manager below starts listening in its own, which runs first
    useEffect(() => {
        const migration = formControllers.getController<IMigrationController>(IMigrationController);

        if (migration.isMigrated && toldOfMigration.current !== initialForm) {
            toldOfMigration.current = initialForm;
            notificationService.showNotification({ type: "info", message: `This report was moved to the current form. ${migration.changes.join(" ")}` });
        }
    }, [formControllers, initialForm, notificationService]);

    useAuditRecorder(formControllers);

    // a paired page is deleted with its partner, which the officer is told by name before it goes
    const confirmDeletePage: ConfirmPageDelete = useCallback((page, linked) => new Promise<boolean>(resolve => {
        const title = page.getDefinition<PageDefinition>().title;
        const partners = linked.map(other => other.getDefinition<PageDefinition>().title).join(" and ");

        modalService.showConfirmModal({
            title: linked.length ? `Delete ${linked.length + 1} pages?` : undefined,
            message: linked.length ? `This ${title} and its ${partners} will both be deleted.` : "Are you sure you want to delete this page?",
            onCancel: async () => resolve(false),
            onConfirm: async () => resolve(true)
        });
    }), [modalService]);

    // components from below report failures by callback, since notifications belong to the host
    const onError = useCallback((message: string) => notificationService.showNotification({ type: "danger", message }), [notificationService]);

    useAuditWriter(formControllers, dataManager, onError);
    const discardChanges = useSessionSnapshots(formControllers, initialForm, dataManager, onError);

    useImperativeHandle(ref, () => ({
        canSave: () => reportEditorService.canSaveForm(controller.form, dataManager),
        discardChanges,
        extractData: () => reportEditorService.extractData(controller.form),
        getBundle: () => reportEditorService.getBundle(controller.form, formControllers),
        getIsDirty: () => controller.form.getIsDirty(),
        save: () => reportEditorService.save(formControllers, dataManager),
        validate: () => {
            const rulesController = formControllers.getRulesController();
            rulesController.validate();

            return rulesController.getIssueCollection().getIssues();
        },
        onPreferencesChanged: preferencesChanged.event
    }), [controller, dataManager, discardChanges, formControllers, preferencesChanged, reportEditorService]);

    // the host keeps the user's preferences; without a store they last as long as the report is open
    useLayoutEffect(() => {
        const store = dataManager?.preferences;
        let isCurrent = true;
        let isLoading = false;

        const load = (loaded: IUserPreferences): void => {
            isLoading = true;
            formControllers.setPreferences(loaded);
            isLoading = false;
        };

        const listener = formControllers.onPreferencesChanged(updated => {
            if (!updated) {
                return;
            }

            preferencesChanged.emit(updated);

            // what was just read is not written straight back
            if (store && !isLoading) {
                store.write(updated).catch(() => onError("Your preferences could not be saved."));
            }
        });

        if (store) {
            store.read()
                .then(stored => isCurrent && load(stored ?? emptyPreferences))
                .catch(() => {
                    if (isCurrent) {
                        load(emptyPreferences);
                        onError("Your preferences could not be loaded.");
                    }
                });
        } else {
            load(emptyPreferences);
        }

        return () => {
            isCurrent = false;
            listener.remove();
        };
    }, [dataManager, formControllers, onError, preferencesChanged]);

    useEffect(() => {
        controller.setConfirmDeletePage(confirmDeletePage);
        return () => controller.setConfirmDeletePage(undefined);
    }, [confirmDeletePage, controller]);

    // the host numbers what it numbers: each page the user adds is asked for its numbers, and a removed page's are released
    useEffect(() => {
        const { name, version } = initialForm.catalogItem;
        const identity = { name, version };
        const assignNumber = dataManager?.assignNumber;
        const releaseNumber = dataManager?.releaseNumber;

        controller.setAssignNumber(assignNumber && (page => assignNumber.call(dataManager, identity, page)));

        // the page is already gone; a release the host couldn't take is only said
        controller.setReleaseNumber(releaseNumber && ((number, page) => releaseNumber.call(dataManager, identity, number, page).catch(() => onError(`Number ${number} could not be released.`))));

        return () => {
            controller.setAssignNumber(undefined);
            controller.setReleaseNumber(undefined);
        };
    }, [controller, dataManager, initialForm, onError]);

    // whatever the form couldn't do for the user is said, as the options' failures are
    useEffect(() => {
        const listener = formControllers.onError(onError);
        return () => listener.remove();
    }, [formControllers, onError]);

    // a drop replaces the whole record, so the officer is asked before one already there is replaced
    const confirmDropReplace = useCallback(({ current, next, type }: IReplaceRecord) => new Promise<boolean>(resolve =>
        modalService.showConfirmModal({
            title: `Replace the ${type}?`,
            message: current && next ? `Replace ${current} with ${next}?` : `Replace the ${type} already here?`,
            onCancel: async () => resolve(false),
            onConfirm: async () => resolve(true)
        })), [modalService]);

    useEffect(() => {
        const dragAndDrop = formControllers.getController<IDragAndDropController>(IDragAndDropController);

        dragAndDrop.setConfirmReplace(confirmDropReplace);
        return () => dragAndDrop.setConfirmReplace(undefined);
    }, [confirmDropReplace, formControllers]);

    // a reviewer reads the whole report, so review is always on paper
    useEffect(() => {
        formControllers.getController<ILayoutController>(ILayoutController).setLayout(mode === "reviewable" ? "paper" : layout ?? "paper");
    }, [formControllers, layout, mode]);

    // a form with a violation list adds a violation by picking it, which its own service lays onto the charge pages; the
    // panel only opens on a draft, so Add closes once it isn't one, whether or not the form's workflow locks its charges
    useEffect(() => {
        if (!initialState.violationListId) {
            return;
        }

        const layoutController = formControllers.getController<ILayoutController>(ILayoutController);

        layoutController.setAddEntry({
            add: () => formControllers.getController<IPanelController>(IPanelController).show("violations"),
            getDisabledReason: () => formControllers.getFormController().form.status === "draft" ? undefined : "Violations can only be added while the citation is a draft"
        });

        return () => layoutController.setAddEntry(undefined);
    }, [formControllers, initialState]);

    // the host's third-party editors open for the form's external fields; with none, those fields show their picture only
    useEffect(() => {
        const externalEditor = formControllers.getController<IExternalEditorController>(IExternalEditorController);

        externalEditor.setOpener(request => externalEditorService.open(request), externalEditorService.editors);
        return () => externalEditor.setOpener(undefined);
    }, [externalEditorService, formControllers]);

    // the host's recognizer hears the officer for this report; the last box focused in it is where dictation goes
    useEffect(() => {
        const dictation = formControllers.getController<IDictationController>(IDictationController);
        const onFocusIn = (event: FocusEvent): void => dictation.focusIn(event.target);

        dictation.setRecognizer(dictationService.recognizer);
        // "dictation help" opens the panel the ? button does
        dictation.setHelpOpener(() => formControllers.getController<IPanelController>(IPanelController).show("dictation"));
        document.addEventListener("focusin", onFocusIn);

        return () => {
            document.removeEventListener("focusin", onFocusIn);
            dictation.setHelpOpener(undefined);
            dictation.setRecognizer(undefined);
        };
    }, [dictationService, formControllers]);

    return (
        <div className="f-report-editor">
            <ModalManager />
            <PanelManager catalogItem={initialForm.catalogItem} dataManager={dataManager} onError={onError} optionRules={optionRules} />
            {reportEditorService.canReview(initialState, dataManager) && (
                <ReviewManager dataManager={dataManager} onError={onError} />
            )}
            <div className="f-report-editor__top">
                <FToolbar>
                    {showOptions && (
                        <ReportEditorOptions
                            catalogItem={initialForm.catalogItem}
                            dataManager={dataManager}
                            onError={onError}
                            optionRules={optionRules}
                            user={user}
                        />
                    )}
                    <WorkflowActions dataManager={dataManager} user={user} />
                </FToolbar>
                <NotificationManager />
            </div>
            <NumbersBanner dataManager={dataManager} onError={onError} />
            <initialForm.Component />
            {showStatusBar !== false && (
                <StatusBar
                    hasReview={isReviewOffered}
                    // the bar sits at the bottom, so its tooltips open upwards
                    tooltipPlacement="top"
                    // offered where its option is, so a host that turns the details off turns this off too
                    onShowDetails={featureService.isOptionShown("details", featureService.getOptionContext(formControllers, dataManager), optionRules)
                        ? () => formControllers.getController<IPanelController>(IPanelController).toggle("details")
                        : undefined}
                    // offered where dictation is, so a host that turns dictation off turns its help off too
                    onShowDictationHelp={isDictationOffered ? () => formControllers.getController<IPanelController>(IPanelController).toggle("dictation") : undefined}
                    onShowIssues={() => validationService.validate(formControllers)}
                    onShowReview={() => reviewService.togglePanel()}
                />
            )}
        </div>
    );
}

/** Renders a loaded form, owning the controllers that drive it unless the host shares its own, and provides them and the report editor's services to everything below. */
export function ReportEditorWorkbench({ controllers, initialForm, setup, ...props }: IReportEditorWorkbenchProps): React.JSX.Element {
    // a new set for each form, unless the host shares its own
    const ownedControllers = useMemo(() => controllers ? undefined : new ControllerManager(), [controllers, initialForm]);

    return (
        // what's inside reaches the report editor's services: its options, panels and modals, and the host's own options
        <ServicesContext.Provider value={setup.services}>
            <ControllerManagerContext.Provider value={controllers ?? ownedControllers!}>
                <ReportEditorContents initialForm={initialForm} {...props} />
            </ControllerManagerContext.Provider>
        </ServicesContext.Provider>
    );
}
