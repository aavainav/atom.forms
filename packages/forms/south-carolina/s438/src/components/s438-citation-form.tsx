import React from "react";
import { useControllerManager, useControllerState, IFormController, FForm, FPageCollection } from "@forms/core";
import { S438FormModel } from "../models/s438-form";

import FrontPage from "./front-page/front-page";
import TrialPage from "./trial-page/trial-page";
import NoticePage from "./notice-page/notice-page";

/** Defines the S438 citation form: its front or trial pages, whichever it is on, and then the notice page. */
export default function S438Form(): React.JSX.Element {
    const controllers = useControllerManager();

    // only the id: the pages and sections follow their own changes, so the root redraws only for a different form
    const formId = useControllerState<IFormController, string | undefined>(IFormController, formController => formController.form.id);
    // read for its page definitions, which never change for the life of a form
    const form = controllers.getFormController<S438FormModel>().form;

    return (
        <FForm id={formId}>
            <FPageCollection
                groups={[
                    {
                        pageDefinition: form.frontPage,
                        children: (binding) => <FrontPage binding={binding} />
                    },
                    {
                        pageDefinition: form.trialPage,
                        children: (binding) => <TrialPage binding={binding} />
                    },
                    {
                        pageDefinition: form.noticePage,
                        children: (binding) => <NoticePage noticePage={binding.get()} />
                    }
                ]}
            />
        </FForm>
    );
}
