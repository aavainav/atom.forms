import React from "react";
import { useControllerManager, useControllerState, IFormController, FForm, FPageCollection } from "@forms/core";

import { PublicContactOrWarningFormModel } from "../models/public-contact-or-warning-form";
import RecordPage from "./record-page/record-page";

/** Defines the public contact/warning form. */
export default function PublicContactOrWarningForm(): React.JSX.Element {
    const controllers = useControllerManager();

    // only the id: the pages and sections follow their own changes, so the root redraws only for a different form
    const formId = useControllerState<IFormController, string | undefined>(IFormController, formController => formController.form.id);
    // read for its page definitions, which never change for the life of a form
    const form = controllers.getFormController<PublicContactOrWarningFormModel>().form;

    return (
        <FForm id={formId}>
            <FPageCollection
                groups={[
                    {
                        pageDefinition: form.recordPage,
                        children: (binding) => (
                            <RecordPage binding={binding} />
                        )
                    }
                ]}
            />
        </FForm>
    );
}
