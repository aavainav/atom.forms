import React from "react";
import { useController, IPanelController, FButton, FIcon, FTooltip } from "@forms/core";

import { IReportEditorOptionProps } from "../../services";

/** Defines the option for choosing a preset to apply to the report. */
export const PresetsOption = ({ title, tooltipPlacement }: IReportEditorOptionProps): React.JSX.Element => {
    const panel = useController<IPanelController>(IPanelController);

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="presets-button" variant="light" type="button" onClick={() => panel.show("presets")}>
                <FIcon icon="bookmark-star" />
            </FButton>
        </FTooltip>
    );
};
