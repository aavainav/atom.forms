import React from "react";
import { useController, IPanelController, FButton, FIcon, FTooltip, TooltipPlacement } from "@forms/core";

/** The option's props, declared here so this package doesn't depend on whoever renders it. */
export interface IAuditOptionProps {
    /** The name the option is offered under, shown as its tooltip. */
    readonly title: string;
    /** Where its tooltip opens, as whoever renders it lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
}

/** Defines the option for opening the report's history. */
export const AuditOption = ({ title, tooltipPlacement }: IAuditOptionProps): React.JSX.Element => {
    const panel = useController<IPanelController>(IPanelController);

    return (
        <FTooltip title={title} placement={tooltipPlacement}>
            <FButton id="audit-button" variant="light" type="button" onClick={() => panel.toggle("audit")}>
                <FIcon icon="clock-history" />
            </FButton>
        </FTooltip>
    );
};
