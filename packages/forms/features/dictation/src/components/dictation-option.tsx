import React from "react";
import { useControllerManager, useControllerState, IDictationController, FButton, FIcon, FTooltip, TooltipPlacement } from "@forms/core";

/** What whoever renders the option hands it. */
export interface IDictationOptionProps {
    /** The name the option is offered under, shown as its tooltip while it isn't listening. */
    readonly title: string;
    /** Where its tooltip opens, as whoever renders it lays it out. */
    readonly tooltipPlacement: TooltipPlacement;
}

/** Defines the option for dictating into the report's boxes: red while it listens. */
export const DictationOption = ({ title, tooltipPlacement }: IDictationOptionProps): React.JSX.Element => {
    const controllers = useControllerManager();

    const isListening = useControllerState<IDictationController, boolean>(IDictationController, dictation => dictation.isListening);

    return (
        // keyed on what it says, so the tooltip follows the state
        <FTooltip key={isListening ? "stop" : "start"} title={isListening ? "Stop dictating" : title} placement={tooltipPlacement}>
            <FButton id="dictation-button" variant={isListening ? "danger" : "light"} type="button" onClick={() => controllers.getController<IDictationController>(IDictationController).toggleListening()}>
                <FIcon icon={isListening ? "mic-fill" : "mic"} />
            </FButton>
        </FTooltip>
    );
};
