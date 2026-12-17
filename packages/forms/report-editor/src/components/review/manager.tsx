import React, { useEffect, useRef } from "react";
import { useService } from "@common/react";
import { useControllerManager, useControllerState, IFormController } from "@forms/core";
import { IReviewController, ReviewLayer } from "@forms/feature-review";
import { IModalService } from "@forms/workbench";

import { IAssistantService, IReportEditorDataManager } from "../../services";

interface IReviewManagerProps {
    /** Where the comments are written back to. Without one, or one with no `writeComments`, they last only as long as the form is on screen. */
    readonly dataManager?: IReportEditorDataManager<any>;

    /** Invoked when the comments cannot be saved. */
    onError: (message: string) => void;
}

/** Mounts the review markers, writes the comments back through the host after every change, and has the assistant read a submitted report. */
export default function ReviewManager({ dataManager, onError }: IReviewManagerProps): React.JSX.Element {
    const controllers = useControllerManager();

    const assistantService = useService<IAssistantService>(IAssistantService);
    const modalService = useService<IModalService>(IModalService);

    const review = controllers.getController<IReviewController>(IReviewController);
    const formId = useControllerState<IFormController, string | undefined>(IFormController, formController => formController.form.id);

    // the assistant reads a submitted report as the supervisor opens it; the service decides whether it can, or already did
    useEffect(() => {
        void assistantService.crossCheck(controllers);
    }, [assistantService, controllers, formId]);

    // read through a ref, so a data manager the host rebuilds on every render does not restart the writer
    const dataManagerRef = useRef(dataManager);
    dataManagerRef.current = dataManager;

    useEffect(() => {
        let isStale = false;
        let isWriting = false;

        // one write at a time; changes arriving meanwhile cost one more write, of the latest comments
        const save = async (): Promise<void> => {
            if (isWriting) {
                isStale = true;
                return;
            }

            isWriting = true;

            try {
                do {
                    isStale = false;
                    await dataManagerRef.current?.writeComments?.(review.comments);
                } while (isStale);
            } catch {
                onError("The review comments could not be saved.");
            } finally {
                isWriting = false;
            }
        };

        const listener = review.onChanged(() => void save());

        return () => listener.remove();
    }, [onError, review]);

    return <ReviewLayer showModal={options => modalService.showModal(options)} />;
}
