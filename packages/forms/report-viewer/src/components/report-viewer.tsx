import React from "react";
import { IActor, IFormIdentity, IReportData, FAsyncLoader, FBanner, FButton, FLoadingIndicator, FormLayout, FormMode, ReportRole } from "@forms/core";

import { IReportViewerComponent, ReportViewerWorkbench } from "./report-viewer-workbench";
import { IInitialForm, IReportViewerDataManager, IReportViewerService, ReportViewerOptionRuleOverrides } from "../services";
import { IReportViewerSetup } from "../setup";

import "@forms/core/theme/_main.scss";

/** Defines how a report is rendered, as opposed to which one is rendered or where its data comes from. */
export interface IReportViewerSettings {
    /** How the form is laid out: as the paper form, or a section at a time; defaults to paper, and is always paper in review. */
    readonly layout?: FormLayout;
    /** How the form's fields and editing affordances behave; defaults to "editable". */
    readonly mode?: FormMode;
    /** The host's overrides of the options' rules, by option id. */
    readonly optionRules?: ReportViewerOptionRuleOverrides;
    /** Whether the options bar is rendered beneath the form. */
    readonly showOptions?: boolean;
    /** Whether the status bar runs along the bottom of the viewer -- what the report is, and how it stands; on unless turned off. */
    readonly showStatusBar?: boolean;
    /** Who is using the report, which the audit records and review comments are attributed to. */
    readonly user?: IActor;
}

export interface IReportViewerProps<TData extends object = IReportData> {
    /** Which form to render, its latest version when none is named. */
    readonly identity: IFormIdentity;
    /** How the user stands to the report, which decides their options and is stamped on their records. */
    readonly role: ReportRole;
    /** The report viewer as `setupReportViewer` set it up: what the report is loaded with, and what everything inside is given. */
    readonly setup: IReportViewerSetup;
    /** Where the form's data is read from and written back to; without one the form is blank and unsaveable. */
    readonly dataManager?: IReportViewerDataManager<TData>;
    /** Reaches the report shown: save, discard, whether it has changes. */
    readonly ref?: React.Ref<IReportViewerComponent>;
    /** How the form is rendered. */
    readonly settings?: IReportViewerSettings;
    /** Starts a new report from this template of the host's, in place of opening one. */
    readonly template?: string;
}

/** Renders a report: resolves, builds and populates the named form, then mounts it with its options and panels. */
export function ReportViewer<TData extends object = IReportData>({ dataManager, identity, ref, role, settings, setup, template }: IReportViewerProps<TData>): React.JSX.Element {
    const reportViewerService = setup.get<IReportViewerService>(IReportViewerService);

    return (
        // grows too, so the room the host gives reaches the viewer inside
        <div id="report-viewer" className="d-flex flex-column flex-grow-1">
            {/* keyed so a changed identity remounts the loader, which runs its op only once */}
            <FAsyncLoader<IInitialForm>
                key={`${identity.name}@${identity.version ?? ""}`}
                op={() => reportViewerService.loadForm(identity, dataManager, template ? "new" : "open", template)}
                loading={<FLoadingIndicator message={`Loading ${identity.name} form...`} />}
                // notifications are mounted with the form, so a report that couldn't be opened says why in its place
                error={(failure, loader) => (
                    <FBanner variant="danger" action={<FButton id="report-viewer-retry" type="button" variant="outline-danger" text="Try again" onClick={() => loader.reload()} />}>
                        <strong>The report could not be opened.</strong> {failure instanceof Error && failure.message ? failure.message : "Something went wrong while it was loading."}
                    </FBanner>
                )}>
                {initialForm => (
                    <ReportViewerWorkbench
                        ref={ref}
                        setup={setup}
                        initialForm={initialForm}
                        dataManager={dataManager}
                        mode={settings?.mode ?? "editable"}
                        optionRules={settings?.optionRules}
                        role={role}
                        showOptions={settings?.showOptions}
                        showStatusBar={settings?.showStatusBar}
                        layout={settings?.layout}
                        user={settings?.user}
                    />
                )}
            </FAsyncLoader>
        </div>
    );
}
