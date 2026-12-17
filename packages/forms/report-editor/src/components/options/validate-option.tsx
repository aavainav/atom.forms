import React from "react";
import { useService } from "@common/react";
import { useControllerManager, FButton, FIcon, FTooltip } from "@forms/core";
import { INotificationService } from "@forms/workbench";

import { IReportEditorOptionProps } from "../../services";
import { IValidationService } from "../../services/validation";

/** Defines the option for validating the current report. */
export const ValidateOption = ({ title, tooltipPlacement }: IReportEditorOptionProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const notificationService = useService<INotificationService>(INotificationService);
    const validationService = useService<IValidationService>(IValidationService);

    const handleValidate = (): void => {
        // the service shows what was found where the layout shows it
        const result = validationService.validate(controllers).getIssues();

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
};
