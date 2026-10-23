import React, { useState } from "react";
import { useForm, IControllerManager, FBanner, FButton } from "@forms/core";

import { IReportViewerDataManager } from "../../services";

interface INumbersBannerProps {
    /** The controllers of the form whose numbers it watches. */
    readonly controllers: IControllerManager;
    /** Where numbers come from; without `assignNumber` the host numbers nothing, and there is nothing to wait for. */
    readonly dataManager?: IReportViewerDataManager<any>;
    /** Says a retry the host refused. */
    readonly onError: (message: string) => void;
}

/** Says, for as long as it holds, that the report is waiting for a number from the host, and asks again on Try again. */
export default function NumbersBanner({ controllers, dataManager, onError }: INumbersBannerProps): React.JSX.Element | null {
    const formController = controllers.getFormController();
    const form = useForm(formController);
    const [isTrying, setIsTrying] = useState(false);
    const unassigned = form.getUnassignedNumbers();

    if (!dataManager?.assignNumber || form.mode !== "editable" || unassigned.length === 0) {
        return null;
    }

    const retry = async (): Promise<void> => {
        setIsTrying(true);

        if (!await formController.fillNumbers()) {
            onError("A number could not be assigned to this report.");
        }

        setIsTrying(false);
    };

    return (
        <FBanner variant="warning" action={<FButton id="numbers-banner-retry" type="button" variant="outline-dark" text="Try again" disabled={isTrying} onClick={retry} />}>
            <strong>This report has no {unassigned[0].toLowerCase()} yet.</strong> You can fill it in and save it, but it can't be submitted or issued until it has one.
        </FBanner>
    );
}
