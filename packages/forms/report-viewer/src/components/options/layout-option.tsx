import React from "react";
import { useControllerManager, useControllers, ILayoutController, FButton, FIcon, FormLayout, FTooltip } from "@forms/core";

import { IReportViewerOptionProps } from "../../services";

/** Switches the form between the paper layout and the wizard, a section at a time. */
export const LayoutOption = ({ tooltipPlacement }: IReportViewerOptionProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const layout = useControllers<FormLayout>(current => current.getController<ILayoutController>(ILayoutController).layout);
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
