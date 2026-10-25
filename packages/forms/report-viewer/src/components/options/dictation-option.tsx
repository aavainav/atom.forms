import React from "react";
import { useControllerManager, useControllers, IDictationController, FButton, FIcon, FTooltip } from "@forms/core";

import { IReportViewerOptionProps } from "../../services";

/** Defines the option for dictating into the report's boxes: red while it listens. */
export const DictationOption = ({ title, tooltipPlacement }: IReportViewerOptionProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const isListening = useControllers<boolean>(current => current.getController<IDictationController>(IDictationController).isListening);

    return (
        // keyed on what it says, so the tooltip follows the state
        <FTooltip key={isListening ? "stop" : "start"} title={isListening ? "Stop dictating" : title} placement={tooltipPlacement}>
            <FButton id="dictation-button" variant={isListening ? "danger" : "light"} type="button" onClick={() => controllers.getController<IDictationController>(IDictationController).toggleListening()}>
                <FIcon icon={isListening ? "mic-fill" : "mic"} />
            </FButton>
        </FTooltip>
    );
};
