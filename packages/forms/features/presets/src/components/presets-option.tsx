import React from "react";
import { useController, IPanelController, FButton, FIcon, FTooltip, TooltipPlacement } from "@forms/core";

/** What whoever renders the option hands it. */
export interface IPresetsOptionProps {
    /** The name the option is offered under, shown as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as whoever renders it lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
}

/** Defines the option for choosing a preset to apply to the report. */
export const PresetsOption = ({ title, tooltipPlacement }: IPresetsOptionProps): React.JSX.Element => {
    const panel = useController<IPanelController>(IPanelController);

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="presets-button" variant="light" type="button" onClick={() => panel.show("presets")}>
                <FIcon icon="bookmark-star" />
            </FButton>
        </FTooltip>
    );
};
