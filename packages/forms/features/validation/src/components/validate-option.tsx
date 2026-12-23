import React from "react";
import { useService } from "@common/react";
import { useControllerManager, FButton, FIcon, FTooltip, TooltipPlacement } from "@forms/core";

import { IValidationService } from "../services/validation";

/** What whoever renders the option hands it. */
export interface IValidateOptionProps {
    /** The name the option is offered under, shown as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as whoever renders it lays it out. */
    readonly tooltipPlacement: TooltipPlacement;

    /** Says how many issues the check found, as a failure is said. */
    readonly onError: (message: string) => void;
    /** Says the check found nothing. */
    readonly onSuccess: (message: string) => void;
}

/** Defines the option for validating the current report. */
export const ValidateOption = ({ onError, onSuccess, title, tooltipPlacement }: IValidateOptionProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const validationService = useService<IValidationService>(IValidationService);

    const handleValidate = (): void => {
        // the service shows what was found where the layout shows it
        const result = validationService.validate(controllers).getIssues();

        if (result.length === 0) {
            onSuccess("No validation issues found.");
        } else {
            onError(`${result.length} validation issue(s) found.`);
        }
    };

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="validate-button" variant="light" type="button" onClick={handleValidate}>
                <FIcon icon="shield-check" />
            </FButton>
        </FTooltip>
    );
};
