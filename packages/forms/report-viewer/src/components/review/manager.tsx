import React, { useEffect, useRef } from "react";
import { useService } from "@common/react";
import { IControllerManager } from "@forms/core";
import { getReviewController, ReviewLayer } from "@forms/review";

import { IModalService, IReportViewerDataManager } from "../../services";

interface IReviewManagerProps {
    /** The controllers belonging to the form being reviewed. */
    readonly controllers: IControllerManager;
    /** Where the comments are written back to. Without one, or one with no `writeComments`, they last only as long as the form is on screen. */
    readonly dataManager?: IReportViewerDataManager<any>;

    /** Invoked when the comments cannot be saved. */
    onError: (message: string) => void;
}

/**
 * Mounts the review markers at the report viewer's root, and writes the comments back through the host's data manager
 * after every change. The comments themselves were loaded with the form; the panel listing them is the panel manager's.
 */
export default function ReviewManager({ controllers, dataManager, onError }: IReviewManagerProps): React.JSX.Element {
    const modalService = useService<IModalService>(IModalService);

    const review = getReviewController(controllers);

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
    }, [review, onError]);

    return <ReviewLayer controllers={controllers} showModal={options => modalService.showModal(options)} />;
}
