import React from "react";
import { useControllerManager, useControllerState, IFormController, FForm, FPageCollection } from "@forms/core";

import { DemoCitationFormModel } from "../models/demo-citation-form";
import CitationPage from "./citation-page/citation-page";
import NoticePage from "./notice-page/notice-page";

/** The demo citation: its citation pages, one per violation, then the notice page, as one tab strip in print order. */
export default function DemoCitationForm(): React.JSX.Element {
    const controllers = useControllerManager();

    // only the id: the pages and sections follow their own changes, so the root redraws only for a different form
    const formId = useControllerState<IFormController, string | undefined>(IFormController, formController => formController.form.id);
    // read for its page definitions, which never change for the life of a form
    const form = controllers.getFormController<DemoCitationFormModel>().form;

    return (
        <FForm id={formId}>
            <FPageCollection
                groups={[
                    {
                        pageDefinition: form.citationPage,
                        children: (binding) => <CitationPage binding={binding} />
                    },
                    {
                        pageDefinition: form.noticePage,
                        children: (binding) => <NoticePage binding={binding} />
                    }
                ]}
            />
        </FForm>
    );
}
