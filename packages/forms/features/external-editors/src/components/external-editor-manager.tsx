import { useEffect } from "react";
import { useService } from "@common/react";
import { useControllerManager, IExternalEditorController, IModalOptions } from "@forms/core";

import { IExternalEditorService } from "../services";

/** The manager's props, declared here so this package doesn't depend on whoever renders it. */
export interface IExternalEditorManagerProps {
    /** Opens a modal at the root of whatever is hosting the report, for the pick of an editor and the editor itself. */
    readonly showModal: (options: IModalOptions) => void;
}

/** Lets the form's external fields open the host's editors, and stops them as it goes; it draws nothing. */
export const ExternalEditorManager = ({ showModal }: IExternalEditorManagerProps): null => {
    const controllers = useControllerManager();

    const externalEditorService = useService<IExternalEditorService>(IExternalEditorService);

    // with no editors registered, an external field shows its picture only
    useEffect(() => {
        const externalEditor = controllers.getController<IExternalEditorController>(IExternalEditorController);

        externalEditor.setOpener(request => externalEditorService.open(request, showModal), externalEditorService.editors);
        return () => externalEditor.setOpener(undefined);
    }, [controllers, externalEditorService, showModal]);

    return null;
};
