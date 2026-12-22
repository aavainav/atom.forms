import React from "react";
import { useService } from "@common/react";
import { useControllerManager, FButton, FIcon, FTooltip } from "@forms/core";
import { IModalService, INotificationService } from "@forms/workbench";

import { TemplatePicker, ITemplateChoice } from "./template-picker";
import { IReportEditorOptionProps, IReportEditorService, IReportTemplate } from "../../services";

/** The option resetting the form to a blank one, from a template the user picks when the host offers some. */
export const NewFormOption = ({ catalogItem, dataManager, title, tooltipPlacement }: IReportEditorOptionProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const modalService = useService<IModalService>(IModalService);
    const notificationService = useService<INotificationService>(INotificationService);
    const reportEditorService = useService<IReportEditorService>(IReportEditorService);

    /** Finds out what to start from, asking the user only when there is more than one thing to start from. Undefined when they cancelled. */
    const chooseTemplate = async (): Promise<ITemplateChoice | undefined> => {
        const { variants } = controllers.getFormController().form;
        let templates: ReadonlyArray<IReportTemplate>;

        try {
            templates = await dataManager?.readTemplates?.() ?? [];
        }
        catch {
            notificationService.showNotification({ type: "danger", message: "The templates could not be loaded." });
            return undefined;
        }

        // the host's default replaces the form's own, so the form's own is on offer only when the host names none
        const selected = templates.find(entry => entry.isDefault)?.id;
        const hasDefault = selected !== undefined;
        const hasVariants = variants.length > 0;

        if (templates.length === 0 && !hasVariants) {
            return {};
        }

        if (hasDefault && templates.length === 1 && !hasVariants) {
            return { template: selected };
        }

        // a form with variants always asks, with its default variant selected and the host's default template laid under it
        let chosen: ITemplateChoice = hasVariants ? { template: selected, variant: controllers.getFormController().form.getDefaultVariant()!.id } : { template: selected };

        return new Promise(resolve => {
            modalService.showModal({
                title: "Start a new report",
                content: TemplatePicker,
                contentProps: {
                    baseTemplate: selected,
                    includeBlank: !hasDefault && !hasVariants,
                    selected: chosen,
                    templates: hasVariants ? templates.filter(entry => !entry.isDefault) : templates,
                    variants,
                    onChange: (choice: ITemplateChoice) => { chosen = choice; }
                },
                actions: [
                    { title: "Cancel", invoke: async () => { resolve(undefined); return { result: true }; } },
                    { title: "Start", primary: true, invoke: async () => { resolve(chosen); return { result: true }; } }
                ],
                close: { invoke: async () => { resolve(undefined); return { result: true }; } },
                persistent: true
            });
        });
    };

    const startNew = async ({ template, variant }: ITemplateChoice): Promise<void> => {
        try {
            // the report on screen is thrown away, and with it what was kept of it to resume
            await dataManager?.snapshots?.delete();
            const loaded = await reportEditorService.loadForm({ name: catalogItem.name, version: catalogItem.version }, dataManager, "new", template, variant);

            reportEditorService.openForm(controllers, loaded);
            // what was said was of the last report
            notificationService.clearNotifications();
        }
        catch (error) {
            notificationService.showNotification({ type: "danger", message: error instanceof Error ? error.message : "The new report could not be started." });
        }
    };

    const handleNewForm = async (): Promise<void> => {
        const choice = await chooseTemplate();

        // cancelling the picker leaves the form as it is, without asking about its changes
        if (!choice) {
            return;
        }

        const start = (): Promise<void> => startNew(choice);
        const form = controllers.getFormController().form;

        if (!form.getIsDirty()) {
            await start();
            return;
        }

        if (!reportEditorService.canSaveForm(form, dataManager)) {
            modalService.showConfirmModal({
                title: "Start a new report?",
                message: "Any unsaved changes on this report will be lost.",
                confirmText: "Start new",
                onCancel: async () => {},
                onConfirm: start
            });

            return;
        }

        modalService.showSaveChangesModal({
            title: "Start a new report?",
            message: "You have unsaved changes. You can save them, discard them and start a new report, or cancel to keep editing.",
            onCancel: async () => {},
            onDiscard: start,
            onSave: async () => {
                await reportEditorService.save(controllers, dataManager);
                await start();
            }
        });
    };

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="new-form-button" variant="light" type="button" onClick={handleNewForm}>
                <FIcon icon="file-earmark-plus" />
            </FButton>
        </FTooltip>
    );
};
