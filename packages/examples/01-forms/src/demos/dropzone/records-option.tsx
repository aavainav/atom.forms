import React from "react";
import { useController, IPanelController, FButton, FIcon, FTooltip, TooltipPlacement } from "@forms/core";

interface IRecordsOptionProps {
    /** The name the option is offered under, which it shows as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as the toolbar lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
}

/** Opens the sandbox's mock records beside the form. */
export const RecordsOption = ({ title, tooltipPlacement }: IRecordsOptionProps): React.JSX.Element => {
    const panel = useController<IPanelController>(IPanelController);

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="records-button" variant="light" type="button" onClick={() => panel.toggle("records")}>
                <FIcon icon="card-list" />
            </FButton>
        </FTooltip>
    );
};
