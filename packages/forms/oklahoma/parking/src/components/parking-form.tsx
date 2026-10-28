import React from "react";
import { useControllerManager, useControllerState, IFormController, FForm, FPageCollection } from "@forms/core";

import { OKParkingFormModel } from "../models/parking-form";
import CitationPage from "./citation-page/citation-page";
import ComplaintPage from "./complaint-page/complaint-page";
import DetailPage from "./detail-page/detail-page";

/** The Oklahoma City parking violation form. Three page groups render as one continuous tab strip in print order, each holding a single page, so add/delete affordances never come into play. */
export default function OKParkingForm(): React.JSX.Element {
    const controllers = useControllerManager();

    // only the id: the pages and sections follow their own changes, so the root redraws only for a different form
    const formId = useControllerState<IFormController, string | undefined>(IFormController, formController => formController.form.id);
    // read for its page definitions, which never change for the life of a form
    const form = controllers.getFormController<OKParkingFormModel>().form;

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
                        pageDefinition: form.complaintPage,
                        children: (binding) => <ComplaintPage binding={binding} />
                    },
                    {
                        pageDefinition: form.detailPage,
                        children: (binding) => (
                            <DetailPage binding={binding} />
                        )
                    }
                ]}
            />
        </FForm>
    );
}
