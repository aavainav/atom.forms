import React from "react";
import { useService } from "@common/react";
import { useControllerManager, useControllerState, useForm, IActor, IAvailableTransition, ILayoutController, FButton, FIcon, FormModel, FToolbarGroup, FTooltip, FWorkflowActions, RuleIssueCollection, RuleIssueSeverity } from "@forms/core";
import { useReviewComments, IReviewController } from "@forms/feature-review";
import { IModalService, INotificationService } from "@forms/workbench";
import { IWorkflowService } from "@forms/workflow";

import { ISaveController } from "../../controllers";
import { IReportEditorDataManager, IReportEditorService, ReportNotKeptError } from "../../services";
import { IValidationService } from "../../services/validation";

interface IWorkflowActionsProps {
    /** Where the form's data goes when it is saved; the save option is offered only with one. */
    readonly dataManager?: IReportEditorDataManager<any>;
    /** The user who is acting upon this form, whether it is an officer, or reviewer. */
    readonly user?: IActor;
}

/** The right of the toolbar: Save, and a button per transition the form can make now. */
export const WorkflowActions = ({ dataManager, user }: IWorkflowActionsProps): React.JSX.Element | null => {
    const controllers = useControllerManager();

    const modalService = useService<IModalService>(IModalService);
    const notificationService = useService<INotificationService>(INotificationService);
    const reportEditorService = useService<IReportEditorService>(IReportEditorService);
    const validationService = useService<IValidationService>(IValidationService);
    const workflowService = useService<IWorkflowService>(IWorkflowService);

    const formController = controllers.getFormController();
    const review = controllers.getController<IReviewController>(IReviewController);

    // the header and the buttons follow the form as it moves, and the comments a guard counts as they are added and resolved
    const form = useForm<FormModel<any>>(formController);
    useReviewComments(review);

    const notifyFailure = (message: string): void => notificationService.showNotification({ type: "danger", message });

    /** Says why the report wasn't kept: each of the host's errors as it worded them, or the error's own words. */
    const notifyError = (error: unknown, fallback: string): void => {
        const messages = error instanceof ReportNotKeptError ? error.errors.map(each => each.message) : [error instanceof Error ? error.message : fallback];
        messages.forEach(notifyFailure);
    };

    // the author writes the report, and only while its workflow leaves it open to editing; a status that closes it sets it viewable
    const canSave = controllers.role === "author" && form.mode === "editable" && reportEditorService.canSaveForm(form, dataManager);

    // a report never saved has something to save even untouched, such as what a template or the form stamped on it
    const arrival = controllers.arrival;
    const isNeverSaved = arrival?.kind === "started" && arrival.formId === form.id && !form.revision;
    const hasChanges = isNeverSaved || form.getIsDirty();
    const isSaving = useControllerState<ISaveController, boolean>(ISaveController, save => save.isSaving);
    const saveTitle = isSaving ? "Saving..." : hasChanges ? "Save" : "No changes to save";

    const handleSave = async (): Promise<void> => {
        try {
            await reportEditorService.save(controllers, dataManager);

            // anything typed while the write was under way wasn't in it, so it still reads unsaved
            const message = formController.form.getIsDirty() ? "Report saved. Changes made while saving aren't saved yet." : "Report saved.";
            notificationService.showNotification({ type: "success", message });
        }
        catch (error) {
            notifyError(error, "The report could not be saved.");
        }
    };

    const apply = async ({ id, transition }: IAvailableTransition, by: IActor, issues: RuleIssueCollection): Promise<void> => {
        try {
            await reportEditorService.transition(controllers, id, by, issues, dataManager);
        }
        catch (error) {
            notifyError(error, `${transition.title} could not be made.`);
            return;
        }

        notificationService.showNotification({ type: "success", message: `${transition.title} complete.` });
    };

    const handleSelect = async (available: IAvailableTransition, by: IActor): Promise<void> => {
        // a report still waiting for a number asks again first, and can't move without one
        if (dataManager?.assignNumber && formController.form.getUnassignedNumbers().length > 0 && !await formController.fillNumbers()) {
            notifyFailure("A number could not be assigned to this report.");
            return;
        }

        const issues = validationService.validate(controllers);
        const errors = issues.getIssues().filter(issue => issue.severity === RuleIssueSeverity.error);

        if (errors.length > 0) {
            notifyFailure(`${errors.length} validation issue(s) must be fixed before "${available.transition.title}".`);

            // the wizard's review lists everything in the way, each with Fix; on paper the panel already does
            const layout = controllers.getController<ILayoutController>(ILayoutController);
            if (layout.layout === "wizard") {
                layout.backToReview();
            }

            return;
        }

        modalService.showConfirmModal({
            title: available.transition.title,
            message: `The report will move from ${FormModel.describeStatus(formController.form.status).toLowerCase()} to ${FormModel.describeStatus(available.transition.to).toLowerCase()}. Continue?`,
            confirmText: available.transition.title,
            onCancel: async () => {},
            onConfirm: () => apply(available, by, issues)
        });
    };

    if (!form.workflow && !canSave) {
        return null;
    }

    return (
        <FToolbarGroup align="end">
            {canSave && (
                // a disabled button raises no mouse events, so its tooltip wraps it, keyed on what it says
                <FTooltip key={saveTitle} title={saveTitle} placement="bottom">
                    <span className="d-inline-block">
                        <FButton id="save-button" variant="light" type="button" disabled={!hasChanges || isSaving} onClick={handleSave}>
                            <FIcon icon="floppy" />
                        </FButton>
                    </span>
                </FTooltip>
            )}
            {form.workflow && <FWorkflowActions transitions={workflowService.getTransitions(form)} openComments={review.openCount} user={user} onSelect={handleSelect} />}
        </FToolbarGroup>
    );
};
