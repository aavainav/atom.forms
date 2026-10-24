import React from "react";
import { useService } from "@common/react";
import { useForm, IActor, IAvailableTransition, IControllerManager, ILayoutController, FButton, FIcon, FormModel, FToolbarGroup, FTooltip, FWorkflowActions, RuleIssueCollection, RuleIssueSeverity } from "@forms/core";
import { useReviewComments, IReviewController } from "@forms/review";
import { IWorkflowService } from "@forms/workflow";

import { IModalService, INotificationService, IReportViewerDataManager, IReportViewerService, ReportNotKeptError } from "../../services";
import { IValidationService } from "../../services/validation";

interface IWorkflowActionsProps {
    /** The controllers belonging to the form this workflow actions is for. */
    readonly controllers: IControllerManager;
    /** Where the form's data goes when it is saved; the save option is offered only with one. */
    readonly dataManager?: IReportViewerDataManager<any>;
    /** The user who is acting upon this form, whether it is an officer, or reviewer. */
    readonly user?: IActor;
}

/** The right of the toolbar: Save, and a button per transition the form can make now. */
export const WorkflowActions = ({ controllers, dataManager, user }: IWorkflowActionsProps): React.JSX.Element | null => {
    const modalService = useService<IModalService>(IModalService);
    const notificationService = useService<INotificationService>(INotificationService);
    const reportViewerService = useService<IReportViewerService>(IReportViewerService);
    const validationService = useService<IValidationService>(IValidationService);
    const workflowService = useService<IWorkflowService>(IWorkflowService);

    const formController = controllers.getFormController();
    const review = controllers.getController(IReviewController);

    // the header and the buttons follow the form as it moves, and the comments a guard counts as they are added and resolved
    const form = useForm(formController);
    useReviewComments(review);

    const notifyFailure = (message: string): void => notificationService.showNotification({ type: "danger", message });

    /** Says why the report wasn't kept: each of the host's errors as it worded them, or the error's own words. */
    const notifyError = (error: unknown, fallback: string): void => {
        const messages = error instanceof ReportNotKeptError ? error.errors.map(each => each.message) : [error instanceof Error ? error.message : fallback];
        messages.forEach(notifyFailure);
    };

    // the author writes the report, and only while its workflow leaves it open to editing; a status that closes it sets it viewable
    const canSave = controllers.role === "author" && form.mode === "editable" && reportViewerService.canSaveForm(form, dataManager);

    // a report never saved has something to save even untouched, such as what a template or the form stamped on it
    const arrival = controllers.arrival;
    const isNeverSaved = arrival?.kind === "started" && arrival.formId === form.id && !form.revision;
    const hasChanges = isNeverSaved || form.getIsDirty();

    const handleSave = async (): Promise<void> => {
        try {
            await reportViewerService.save(controllers, dataManager);
            notificationService.showNotification({ type: "success", message: "Report saved." });
        }
        catch (error) {
            notifyError(error, "The report could not be saved.");
        }
    };

    const apply = async ({ id, transition }: IAvailableTransition, by: IActor, issues: RuleIssueCollection): Promise<void> => {
        try {
            await reportViewerService.transition(controllers, id, by, issues, dataManager);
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
            const layout = controllers.getController(ILayoutController);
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
                <FTooltip key={hasChanges ? "save" : "saved"} title={hasChanges ? "Save" : "No changes to save"} placement="bottom">
                    <span className="d-inline-block">
                        <FButton id="save-button" variant="light" type="button" disabled={!hasChanges} onClick={handleSave}>
                            <FIcon icon="floppy" />
                        </FButton>
                    </span>
                </FTooltip>
            )}
            {form.workflow && <FWorkflowActions transitions={workflowService.getTransitions(form)} openComments={review.openCount} user={user} onSelect={handleSelect} />}
        </FToolbarGroup>
    );
}
