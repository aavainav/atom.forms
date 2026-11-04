import React from "react";
import { useController, FButton, FIcon, FTooltip } from "@forms/core";

import { IPanelController } from "../../controllers";
import { IReportViewerOptionProps } from "../../services";

/** Defines the option for creating another report for one of this report's people. */
export const CreateReportOption = ({ title, tooltipPlacement }: IReportViewerOptionProps): React.JSX.Element => {
    const panel = useController<IPanelController>(IPanelController);

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="create-report-button" variant="light" type="button" onClick={() => panel.toggle("create-report")}>
                <FIcon icon="file-earmark-medical" />
            </FButton>
        </FTooltip>
    );
};
