import React from "react";
import { FButton, FIcon, FTooltip } from "@forms/core";

import { getPanelController } from "../../controllers";
import { IReportViewerOptionProps } from "../../services";

/** Defines the option for opening everything about the report. */
export const DetailsOption = ({ controllers, title }: IReportViewerOptionProps): React.JSX.Element => (
    <FTooltip title={title} placement="right">
        <FButton id="details-button" variant="light" type="button" onClick={() => getPanelController(controllers).toggle("details")}>
            <FIcon icon="info-circle" />
        </FButton>
    </FTooltip>
);
