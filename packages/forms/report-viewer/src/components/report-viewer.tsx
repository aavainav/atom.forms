import React, { forwardRef } from "react";
import { useService } from "@common/react";
import { IActor, IFormIdentity, IReportData, IUserPreferences, FAsyncLoader, FLoadingIndicator, FormMode, ReportRole } from "@forms/core";

import { IReportViewerComponent, ReportViewerForm } from "./report-viewer-form";
import { IInitialForm, IReportViewerDataManager, IReportViewerService, ReportViewerOptionRuleOverrides } from "../services";

import "@forms/core/theme/_main.scss";

/** Defines how a report is rendered, as opposed to which one is rendered or where its data comes from. */
export interface IReportViewerSettings {
    /** How the form's fields and editing affordances behave. Defaults to "editable". */
    readonly mode?: FormMode;
    /** The host's overrides of the options' rules, by option id. */
    readonly optionRules?: ReportViewerOptionRuleOverrides;
    /** The user's own settings, used as given; without them they are kept in the browser's storage. */
    readonly preferences?: IUserPreferences;
    /** Whether the options bar is rendered beneath the form. */
    readonly showOptions?: boolean;
    /** Who is using the report, which the audit records and review comments are attributed to. */
    readonly user?: IActor;
}

export interface IReportViewerProps<TData extends object = IReportData> {
    /** Which form to render, its latest version when none is named. */
    readonly identity: IFormIdentity;
    /** How the user stands to the report, which decides their options and is stamped on their records. */
    readonly role: ReportRole;
    /** Where the form's data is read from and written back to; without one the form is blank and unsaveable. */
    readonly dataManager?: IReportViewerDataManager<TData>;
    /** How the form is rendered. */
    readonly settings?: IReportViewerSettings;
    /** Starts a new report from this template of the host's, in place of opening one. */
    readonly template?: string;
}

/** Renders a report: resolves, builds and populates the named form, then mounts it with its options and panels. */
function ReportViewerInner<TData extends object = IReportData>({ identity, dataManager, role, settings, template }: IReportViewerProps<TData>, ref: React.ForwardedRef<IReportViewerComponent>): React.JSX.Element {
    const reportViewerService = useService<IReportViewerService>(IReportViewerService);

    return (
        <div id="report-viewer" className="d-flex flex-column">
            {/* keyed so a changed identity remounts the loader, which runs its op only once */}
            <FAsyncLoader<IInitialForm>
                key={`${identity.name}@${identity.version ?? ""}`}
                op={() => reportViewerService.loadForm(identity, dataManager, template ? "new" : "open", template)}
                loading={<FLoadingIndicator message={`Loading ${identity.name} form...`} />}>
                {initialForm => (
                    <ReportViewerForm
                        ref={ref}
                        initialForm={initialForm}
                        dataManager={dataManager}
                        mode={settings?.mode ?? "editable"}
                        optionRules={settings?.optionRules}
                        preferences={settings?.preferences}
                        role={role}
                        showOptions={settings?.showOptions}
                        user={settings?.user}
                    />
                )}
            </FAsyncLoader>
        </div>
    );
}

// cast back to generic, since forwardRef erases the type parameter
export const ReportViewer = forwardRef(ReportViewerInner) as <TData extends object = IReportData>(
    props: IReportViewerProps<TData> & { ref?: React.Ref<IReportViewerComponent> }
) => React.JSX.Element;
