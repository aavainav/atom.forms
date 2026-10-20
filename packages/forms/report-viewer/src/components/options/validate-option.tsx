import React from "react";
import { useService } from "@common/react";
import { useControllers, FButton, FIcon, FTooltip } from "@forms/core";

import { INotificationService, IReportViewerOptionProps } from "../../services";
import { IValidationService } from "../../services/validation";


/** Defines the option for validating the current report. */
export const ValidateOption = ({ controllers, title, tooltipPlacement }: IReportViewerOptionProps): React.JSX.Element => {
    const notificationService = useService<INotificationService>(INotificationService);
    const validationService = useService<IValidationService>(IValidationService);

    const isWizard = useControllers(controllers, current => current.getLayoutController().layout === "wizard");

    const handleValidate = (): void => {
        // the wizard shows what was found under each box on the step, so the panel is left for whoever opens it
        const result = (isWizard ? validationService.check(controllers) : validationService.validate(controllers)).getIssues();

        notificationService.showNotification(
            result.length === 0
                ? { type: "success", message: "No validation issues found." }
                : { type: "danger", message: `${result.length} validation issue(s) found.` }
        );
    };

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="validate-button" variant="light" type="button" onClick={handleValidate}>
                <FIcon icon="shield-check" />
            </FButton>
        </FTooltip>
    );
}
