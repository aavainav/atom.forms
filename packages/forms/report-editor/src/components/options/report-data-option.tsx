import React from "react";
import { useService } from "@common/react";
import { useControllerManager, FButton, FIcon, FTooltip } from "@forms/core";
import { IAuditController } from "@forms/feature-audit";
import { IModalService, INotificationService } from "@forms/workbench";

import { IReportDataTab, ReportDataDialog } from "./report-data-dialog";
import { IReportEditorOptionProps, IReportEditorService } from "../../services";

/** Defines the option for viewing the data held about the current report: what it would be saved as, its audit history, its review comments, its workflow history, and all of it together. */
export const ReportDataOption = ({ title, tooltipPlacement }: IReportEditorOptionProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const modalService = useService<IModalService>(IModalService);
    const notificationService = useService<INotificationService>(INotificationService);
    const reportEditorService = useService<IReportEditorService>(IReportEditorService);

    const copy = async (tab: IReportDataTab): Promise<void> => {
        try {
            await navigator.clipboard.writeText(tab.json);
            controllers.getController<IAuditController>(IAuditController).recordDataCopied(tab.id);
            notificationService.showNotification({ type: "success", message: `${tab.title} copied.` });
        }
        catch (error) {
            // the browser can refuse the clipboard; say so rather than silently doing nothing
            notificationService.showNotification({ type: "danger", message: error instanceof Error ? error.message : `${tab.title} could not be copied.` });
        }
    };

    const showDialog = (): void => {
        // the form controller owns the current model and replaces it on every edit, so it is read at click time
        const bundle = reportEditorService.getBundle(controllers.getFormController().form, controllers);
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

        // shown through the modal service so it opens at the report editor's root, not under the fixed options bar's backdrop
        modalService.showModal({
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
