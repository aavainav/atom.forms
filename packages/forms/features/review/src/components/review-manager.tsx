import React, { useEffect, useRef } from "react";
import { useService } from "@common/react";
import { useControllerManager, useControllerState, IFormController, IModalOptions } from "@forms/core";

import { IReviewController } from "../controllers";
import { ICommentStore } from "../models";
import { IAssistantService } from "../services";
import { ReviewLayer } from "./review-layer";

/** The manager's props, declared here so this package doesn't depend on whoever renders it. */
export interface IReviewManagerProps {
    /** Invoked when the comments cannot be saved. */
    readonly onError: (message: string) => void;
    /** Opens a modal at the root of whatever is hosting the report, for a field's thread. */
    readonly showModal: (options: IModalOptions) => void;
    /** Where the comments are kept; every comment is written to it after each change. */
    readonly store: ICommentStore;
}

/** Mounts the review markers, writes the comments to the store after every change, and has the assistant read a submitted report. */
export const ReviewManager = ({ onError, showModal, store }: IReviewManagerProps): React.JSX.Element => {
    const controllers = useControllerManager();
    const assistantService = useService<IAssistantService>(IAssistantService);

    const review = controllers.getController<IReviewController>(IReviewController);
    const formId = useControllerState<IFormController, string | undefined>(IFormController, formController => formController.form.id);

    // the assistant reads a submitted report as the supervisor opens it; the service decides whether it can, or already did
    useEffect(() => {
        void assistantService.crossCheck(controllers);
    }, [assistantService, controllers, formId]);

    // read through a ref, so a store the host rebuilds on every render does not restart the effect
    const storeRef = useRef<ICommentStore>(store);
    storeRef.current = store;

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
                    await storeRef.current.write(review.comments);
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

    return <ReviewLayer showModal={showModal} />;
};
