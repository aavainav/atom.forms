import React from "react";
import { useControllerManager, IModalOptions, IReportData, FButton, FIcon, FTooltip, TooltipPlacement } from "@forms/core";
import { IAuditController, AuditRecord } from "@forms/feature-audit";
import { IReviewComment } from "@forms/feature-review";

import { IReportDataTab, ReportDataDialog } from "./report-data-dialog";

/** Everything held about a report, as one object: what the dialog shows, as a host is handed it to keep or export. */
export interface IReportDataBundle {
    /** The audit history: what was loaded for the report, then what has been raised since. */
    readonly audit: ReadonlyArray<AuditRecord>;
    /** Every review comment. */
    readonly comments: ReadonlyArray<IReviewComment>;
    /** The report's data, with the identity and status stamped on it, as the host's record store receives it. */
    readonly data: IReportData;
    /** When the bundle was made, in milliseconds since the epoch. */
    readonly exportedAt: number;
    /** The shape of the bundle, for a host reading one back to tell which it is. */
    readonly version: 1;
}

/** What whoever renders the option hands it. */
export interface IReportDataOptionProps {
    /** The name the option is offered under, shown as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as whoever renders it lays it out. */
    readonly tooltipPlacement: TooltipPlacement;

    /** Gathers everything held about the report as it stands, each time the dialog opens. */
    readonly getBundle: () => IReportDataBundle;
    /** Says the browser refused a copy. */
    readonly onError: (message: string) => void;
    /** Says what was copied. */
    readonly onSuccess: (message: string) => void;
    /** Opens the dialog at the root of whatever is hosting the report, not under the toolbar. */
    readonly showModal: (options: IModalOptions) => void;
}

/** Defines the option for viewing the data held about the current report: what it would be saved as, its audit history, its review comments, its workflow history, and all of it together. */
export const ReportDataOption = ({ getBundle, onError, onSuccess, showModal, title, tooltipPlacement }: IReportDataOptionProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const copy = async (tab: IReportDataTab): Promise<void> => {
        try {
            await navigator.clipboard.writeText(tab.json);
            controllers.getController<IAuditController>(IAuditController).recordDataCopied(tab.id);
            onSuccess(`${tab.title} copied.`);
        }
        catch (error) {
            // the browser can refuse the clipboard; say so rather than silently doing nothing
            onError(error instanceof Error ? error.message : `${tab.title} could not be copied.`);
        }
    };

    const showDialog = (): void => {
        // gathered at click time, so it holds the report as it stands
        const bundle = getBundle();
        const format = (value: unknown): string => JSON.stringify(value, null, 2);

        const tabs: ReadonlyArray<IReportDataTab> = [
            { id: "data", title: "Report data", json: format(bundle.data) },
            { id: "audit", title: "Audit history", json: format(bundle.audit) },
            { id: "comments", title: "Comments", json: format(bundle.comments) },
            // a form with no workflow has no history to show, and the tab would only be empty
            ...(bundle.data.workflow ? [{ id: "workflow", title: "Workflow", json: format(bundle.data.workflow) }] : []),
            // the whole bundle, as a host is handed it by `writeBundle`
            { id: "all", title: "All data", json: format(bundle) }
        ];

        // the modal's actions are fixed when it opens, so the dialog reports its tab back here
        let active = tabs[0];

        // opened at the root of whatever hosts the report, not under the toolbar's backdrop
        showModal({
            title: "Report data",
            content: ReportDataDialog,
            contentProps: { tabs, onChange: (tab: IReportDataTab) => { active = tab; controllers.getController<IAuditController>(IAuditController).recordDataViewed(tab.id); } },
            size: "xl",
            close: { invoke: async () => ({ result: true }) },
            actions: [
                {
                    title: "Copy",
                    // only a true result closes the modal, so copying leaves the data on screen to copy again
                    invoke: async () => {
                        await copy(active);
                        return { result: false };
                    }
                },
                { title: "Close", primary: true, invoke: async () => ({ result: true }) }
            ]
        });

        // the dialog opens on the first tab
        controllers.getController<IAuditController>(IAuditController).recordDataViewed(tabs[0].id);
    };

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="report-data-button" variant="light" type="button" onClick={showDialog}>
                <FIcon icon="braces" />
            </FButton>
        </FTooltip>
    );
};
