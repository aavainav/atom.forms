import React from "react";
import { useControllerManager, useControllerState, ILayoutController, FButton, FIcon, FormLayout, FTooltip, TooltipPlacement } from "@forms/core";

/** What whoever renders the option hands it. */
export interface ILayoutOptionProps {
    /** Where its tooltip opens, as whoever renders it lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
}

/** Switches the form between the paper layout and the wizard, a section at a time. */
export const LayoutOption = ({ tooltipPlacement }: ILayoutOptionProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const layout = useControllerState<ILayoutController, FormLayout>(ILayoutController, current => current.layout);
    const isWizard = layout === "wizard";

    return (
        // keyed on the layout, since bootstrap reads a tooltip's title once, as it is set up
        <FTooltip key={layout} title={isWizard ? "Switch to paper" : "Switch to the wizard"} placement={tooltipPlacement}>
            <FButton id="layout-button" variant="light" type="button" onClick={() => controllers.getController<ILayoutController>(ILayoutController).setLayout(isWizard ? "paper" : "wizard")}>
                <FIcon icon={isWizard ? "file-earmark-text" : "list-ol"} />
            </FButton>
        </FTooltip>
    );
};
