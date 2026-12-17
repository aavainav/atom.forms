import React from "react";
import { useService } from "@common/react";
import { useControllerManager, useControllerState, FButton, FLoadingIndicator } from "@forms/core";

import { IAssistantController, CrossCheckStatus } from "../../controllers/assistant-controller";
import { IAssistantService } from "../../services/assistant";

/** Says how the assistant's reading of the report stands, at the top of the review panel; nothing once it made suggestions, which speak for themselves. */
export function AssistantNotice(): React.JSX.Element | null {
    const controllers = useControllerManager();
    const assistantService = useService<IAssistantService>(IAssistantService);

    const status = useControllerState<IAssistantController, CrossCheckStatus>(IAssistantController, check => check.status);
    const suggestionCount = useControllerState<IAssistantController, number>(IAssistantController, check => check.suggestionCount);

    switch (status) {
        case "checking":
            return <div className="f-assistant-notice"><FLoadingIndicator message="The assistant is reading the report..." /></div>;
        case "failed":
            return (
                <div className="f-assistant-notice">
                    The assistant couldn't read the report. <FButton id="assistant-retry" type="button" variant="link" text="Try again" onClick={() => void assistantService.crossCheck(controllers)} />
                </div>
            );
        case "done":
            return suggestionCount === 0 ? <div className="f-assistant-notice">The assistant found nothing to suggest.</div> : null;
        default:
            return null;
    }
}
