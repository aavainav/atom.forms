import React from "react";
import { useController, FButton, FIcon, FTooltip } from "@forms/core";

import { IPanelController } from "../../controllers";
import { IReportViewerOptionProps } from "../../services";

/** Defines the option for opening everything about the report. */
export const DetailsOption = ({ title, tooltipPlacement }: IReportViewerOptionProps): React.JSX.Element => {
    const panel = useController<IPanelController>(IPanelController);

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="details-button" variant="light" type="button" onClick={() => panel.toggle("details")}>
                <FIcon icon="info-circle" />
            </FButton>
        </FTooltip>
    );
};
