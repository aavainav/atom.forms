import React from "react";
import { FButton, FIcon, FTooltip } from "@forms/core";

import { getPanelController } from "../../controllers";
import { IReportViewerOptionProps } from "../../services";

/** Defines the option for opening the report's history. */
export const AuditOption = ({ controllers, title, tooltipPlacement }: IReportViewerOptionProps): React.JSX.Element => (
    <FTooltip title={title} placement={tooltipPlacement}>
        <FButton id="audit-button" variant="light" type="button" onClick={() => getPanelController(controllers).toggle("audit")}>
            <FIcon icon="clock-history" />
        </FButton>
    </FTooltip>
);
