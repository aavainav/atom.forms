import React from "react";
import { useController, FButton, FIcon, FTooltip } from "@forms/core";

import { IPanelController } from "../../controllers";
import { IReportViewerOptionProps } from "../../services";

/** Defines the option for creating a citation for one of a crash report's people. */
export const CreateCitationOption = ({ title, tooltipPlacement }: IReportViewerOptionProps): React.JSX.Element => {
    const panel = useController<IPanelController>(IPanelController);

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="create-citation-button" variant="light" type="button" onClick={() => panel.toggle("citation")}>
                <FIcon icon="file-earmark-medical" />
            </FButton>
        </FTooltip>
    );
};
