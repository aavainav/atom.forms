import React from "react";
import { useControllerManager, useControllerState, IFormController, FForm, FPageCollection } from "@forms/core";

import { OKTrafficFormModel } from "../models/traffic-form";
import ComplaintPage from "./complaint-page/complaint-page";
import SupplementPage from "./supplement-page/supplement-page";
import WarrantPage from "./warrant-page/warrant-page";

/** The Oklahoma City traffic citation form. Three page groups render as one continuous tab strip in print order, each holding a single page, so add/delete affordances never come into play. */
export default function OKTrafficForm(): React.JSX.Element {
    const controllers = useControllerManager();

    // only the id: the pages and sections follow their own changes, so the root redraws only for a different form
    const formId = useControllerState<IFormController, string | undefined>(IFormController, formController => formController.form.id);
    // read for its page definitions, which never change for the life of a form
    const form = controllers.getFormController<OKTrafficFormModel>().form;

    return (
        <FForm id={formId}>
            <FPageCollection
                groups={[
                    {
                        pageDefinition: form.complaintPage,
                        children: (binding) => (
                            <ComplaintPage binding={binding} />
                        )
                    },
                    {
                        pageDefinition: form.warrantPage,
                        children: (binding) => <WarrantPage binding={binding} />
                    },
                    {
                        pageDefinition: form.supplementPage,
                        children: (binding) => (
                            <SupplementPage binding={binding} />
                        )
                    }
                ]}
            />
        </FForm>
    );
}
