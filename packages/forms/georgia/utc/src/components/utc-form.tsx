import React from "react";
import { useControllerManager, useControllerState, IFormController, FForm, FPageCollection } from "@forms/core";

import { GAUTCFormModel } from "../models/utc-form";
import CitationPage from "./citation-page/citation-page";
import CourtPage from "./court-page/court-page";

/** The Georgia uniform traffic citation, summons, and accusation. Both page groups render as one continuous tab strip in print order -- citation face, then the court copy's reverse -- each holding a single page, so add/delete affordances never come into play. */
export default function GAUTCForm(): React.JSX.Element {
    const controllers = useControllerManager();

    // only the id: the pages and sections follow their own changes, so the root redraws only for a different form
    const formId = useControllerState<IFormController, string | undefined>(IFormController, formController => formController.form.id);
    // read for its page definitions, which never change for the life of a form
    const form = controllers.getFormController<GAUTCFormModel>().form;

    return (
        <FForm id={formId}>
            <FPageCollection
                groups={[
                    {
                        pageDefinition: form.citationPage,
                        children: (binding) => (
                            <CitationPage binding={binding} />
                        )
                    },
                    {
                        pageDefinition: form.courtPage,
                        children: (binding) => <CourtPage binding={binding} />
                    }
                ]}
            />
        </FForm>
    );
}
