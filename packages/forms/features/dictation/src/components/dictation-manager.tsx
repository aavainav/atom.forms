import { useEffect } from "react";
import { useService } from "@common/react";
import { useControllerManager, IDictationController, IPanelController } from "@forms/core";

import { IDictationService } from "../services";

/** Hands the host's recognizer to the report's dictation, follows focus to the box dictation goes to, and has "dictation help" open its panel; it draws nothing. */
export const DictationManager = (): null => {
    const controllers = useControllerManager();

    const dictationService = useService<IDictationService>(IDictationService);

    // the host's recognizer hears the officer for this report; the last box focused in it is where dictation goes
    useEffect(() => {
        const dictation = controllers.getController<IDictationController>(IDictationController);
        const onFocusIn = (event: FocusEvent): void => dictation.focusIn(event.target);

        dictation.setRecognizer(dictationService.recognizer);
        // "dictation help" opens the panel the ? button does
        dictation.setHelpOpener(() => controllers.getController<IPanelController>(IPanelController).show("dictation"));
        document.addEventListener("focusin", onFocusIn);

        return () => {
            document.removeEventListener("focusin", onFocusIn);
            dictation.setHelpOpener(undefined);
            dictation.setRecognizer(undefined);
        };
    }, [controllers, dictationService]);

    return null;
};
