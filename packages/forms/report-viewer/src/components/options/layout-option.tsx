import React from "react";
import { useControllers, ILayoutController, FButton, FIcon, FTooltip } from "@forms/core";

import { IReportViewerOptionProps } from "../../services";

/** Switches the form between the paper layout and the wizard, a section at a time. */
export const LayoutOption = ({ controllers, tooltipPlacement }: IReportViewerOptionProps): React.JSX.Element => {
    const layout = useControllers(controllers, current => current.getController(ILayoutController).layout);
    const isWizard = layout === "wizard";

    return (
        // keyed on the layout, since bootstrap reads a tooltip's title once, as it is set up
        <FTooltip key={layout} title={isWizard ? "Switch to paper" : "Switch to the wizard"} placement={tooltipPlacement}>
            <FButton id="layout-button" variant="light" type="button" onClick={() => controllers.getController(ILayoutController).setLayout(isWizard ? "paper" : "wizard")}>
                <FIcon icon={isWizard ? "file-earmark-text" : "list-ol"} />
            </FButton>
        </FTooltip>
    );
};
