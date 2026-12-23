import React from "react";
import { useController, IPanelController, FButton, FIcon, FTooltip, TooltipPlacement } from "@forms/core";

/** What whoever renders the option hands it. */
export interface IDetailsOptionProps {
    /** The name the option is offered under, shown as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as whoever renders it lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
}

/** Defines the option for opening everything about the report. */
export const DetailsOption = ({ title, tooltipPlacement }: IDetailsOptionProps): React.JSX.Element => {
    const panel = useController<IPanelController>(IPanelController);

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="details-button" variant="light" type="button" onClick={() => panel.toggle("details")}>
                <FIcon icon="info-circle" />
            </FButton>
        </FTooltip>
    );
};
