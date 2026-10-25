import React from "react";
import { useController, FButton, FIcon, FTooltip } from "@forms/core";

import { IPanelController } from "../../controllers";
import { IReportViewerOptionProps } from "../../services";

/** Defines the option for opening the report's history. */
export const AuditOption = ({ title, tooltipPlacement }: IReportViewerOptionProps): React.JSX.Element => {
    const panel = useController<IPanelController>(IPanelController);

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="audit-button" variant="light" type="button" onClick={() => panel.toggle("audit")}>
                <FIcon icon="clock-history" />
            </FButton>
        </FTooltip>
    );
};
