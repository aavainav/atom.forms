import React, { useCallback } from "react";
import { ServicesContext } from "@common/react";
import { IActor, IFormIdentity, IReportData, FAsyncLoader, FBanner, FButton, FLoadingIndicator, FormLayout, FormMode, ReportRole } from "@forms/core";
import { INotificationService, Workbench } from "@forms/workbench";

import { PanelManager } from "./panel";
import { IReportEditorComponent, ReportEditorContents } from "./report-editor-contents";
import { ReportEditorOptions } from "./report-editor-options";
import { ReportProvider } from "./report-provider";
import { ReportIdentity, ReportState } from "./status-bar";
import { WorkflowActions } from "./workflow";
import { IHostWarningService, IInitialForm, IReportEditorDataManager, IReportEditorService, ReportEditorOptionRuleOverrides } from "../services";
import { IReportEditorSetup } from "../setup";

import "@forms/core/theme/_main.scss";

/** Defines how a report is rendered, as opposed to which one is rendered or where its data comes from. */
export interface IReportEditorSettings {
    /** How the form is laid out: as the paper form, or a section at a time; defaults to paper, and is always paper in review. */
    readonly layout?: FormLayout;
    /** How the form's fields and editing affordances behave; defaults to "editable". */
    readonly mode?: FormMode;
    /** The host's overrides of the options' rules, by option id. */
    readonly optionRules?: ReportEditorOptionRuleOverrides;
    /** Whether the options bar is rendered beneath the form. */
    readonly showOptions?: boolean;
    /** Whether the status bar runs along the bottom of the report editor -- what the report is, and how it stands; on unless turned off. */
    readonly showStatusBar?: boolean;
    /** Who is using the report, which the audit records and review comments are attributed to. */
    readonly user?: IActor;
}

export interface IReportEditorProps<TData extends object = IReportData> {
    /** Which form to render, its latest version when none is named. */
    readonly identity: IFormIdentity;
    /** How the user stands to the report, which decides their options and is stamped on their records. */
    readonly role: ReportRole;
    /** The report editor as `setupReportEditor` set it up: what the report is loaded with, and what everything inside is given. */
    readonly setup: IReportEditorSetup;
    /** Where the form's data is read from and written back to; without one the form is blank and unsaveable. */
    readonly dataManager?: IReportEditorDataManager<TData>;
    /** Reaches the report shown: save, discard, whether it has changes. */
    readonly ref?: React.Ref<IReportEditorComponent>;
    /** How the form is rendered. */
    readonly settings?: IReportEditorSettings;
    /** Starts a new report from this template of the host's, in place of opening one. */
    readonly template?: string;
}

/** Renders a report: resolves, builds and populates the named form, then mounts it with its options and panels. */
export function ReportEditor<TData extends object = IReportData>({ dataManager, identity, ref, role, settings, setup, template }: IReportEditorProps<TData>): React.JSX.Element {
    const hostWarningService = setup.get<IHostWarningService>(IHostWarningService);
    const notificationService = setup.get<INotificationService>(INotificationService);
    const reportEditorService = setup.get<IReportEditorService>(IReportEditorService);
    const mode = settings?.mode ?? "editable";
    const showStatusBar = settings?.showStatusBar !== false;

    // what an option or a panel couldn't do is said in the notifications, as the report's own failures are
    const onError = useCallback((message: string) => notificationService.showNotification({ type: "danger", message }), [notificationService]);
    // what an option or a panel did as asked is said there too
    const onSuccess = useCallback((message: string) => notificationService.showNotification({ type: "success", message }), [notificationService]);

    return (
        // what's inside reaches the report editor's services: its options, panels and modals, and the host's own options
        <ServicesContext.Provider value={setup.services}>
            {/* grows too, so the room the host gives reaches the workbench inside */}
            <div id="report-editor" className="d-flex flex-column flex-grow-1">
                {/* keyed so a changed identity remounts the loader, which runs its op only once */}
                <FAsyncLoader<IInitialForm>
                    key={`${identity.name}@${identity.version ?? ""}`}
                    op={() => {
                        // a store the host left out is told to its developer, as the report loads
                        if (dataManager) {
                            hostWarningService.checkDataManager(dataManager);
                        }

                        return reportEditorService.loadForm(identity, dataManager, template ? "new" : "open", template);
                    }}
                    loading={<FLoadingIndicator message={`Loading ${identity.name} form...`} />}
                    // notifications are mounted with the form, so a report that couldn't be opened says why in its place
                    error={(failure, loader) => (
                        <FBanner variant="danger" action={<FButton id="report-editor-retry" type="button" variant="outline-danger" text="Try again" onClick={() => loader.reload()} />}>
                            <strong>The report could not be opened.</strong> {failure instanceof Error && failure.message ? failure.message : "Something went wrong while it was loading."}
                        </FBanner>
                    )}>
                    {initialForm => (
                        <ReportProvider initialForm={initialForm} mode={mode} role={role} user={settings?.user}>
                            <Workbench
                                // the options at the toolbar's start, when the host shows them
                                toolbar={settings?.showOptions && (
                                    <ReportEditorOptions
                                        catalogItem={initialForm.catalogItem}
                                        dataManager={dataManager}
                                        onError={onError}
                                        onSuccess={onSuccess}
                                        optionRules={settings?.optionRules}
                                        user={settings?.user}
                                    />
                                )}
                                // Save and the workflow's buttons at its end, shown with or without the options
                                actions={<WorkflowActions dataManager={dataManager} user={settings?.user} />}
                                // the report's panels, offered where their options are
                                panel={(
                                    <PanelManager
                                        catalogItem={initialForm.catalogItem}
                                        dataManager={dataManager}
                                        onError={onError}
                                        onSuccess={onSuccess}
                                        optionRules={settings?.optionRules}
                                    />
                                )}
                                // what the report is at the status bar's start and how it stands at its end, unless the host turns the bar off
                                statusStart={showStatusBar && <ReportIdentity />}
                                statusEnd={showStatusBar && (
                                    <ReportState
                                        dataManager={dataManager}
                                        optionRules={settings?.optionRules}
                                        // the bar sits at the bottom, so its tooltips open upwards
                                        tooltipPlacement="top"
                                    />
                                )}
                            >
                                <ReportEditorContents
                                    ref={ref}
                                    initialForm={initialForm}
                                    dataManager={dataManager}
                                    mode={mode}
                                    layout={settings?.layout}
                                />
                            </Workbench>
                        </ReportProvider>
                    )}
                </FAsyncLoader>
            </div>
        </ServicesContext.Provider>
    );
}
