import React from "react";
import { useController, IPanelController, FButton, FIcon, FTooltip, TooltipPlacement } from "@forms/core";

/** What whoever renders the option hands it. */
export interface ICreateReportOptionProps {
    /** The name the option is offered under, shown as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as whoever renders it lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
}

/** Defines the option for creating another report for one of this report's people. */
export const CreateReportOption = ({ title, tooltipPlacement }: ICreateReportOptionProps): React.JSX.Element => {
    const panel = useController<IPanelController>(IPanelController);

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="create-report-button" variant="light" type="button" onClick={() => panel.toggle("create-report")}>
                <FIcon icon="person-plus" />
            </FButton>
        </FTooltip>
    );
};
