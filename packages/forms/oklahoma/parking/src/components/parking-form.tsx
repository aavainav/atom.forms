import React from "react";
import { useControllerManager, useForm, FForm, FPageCollection } from "@forms/core";

import { OKParkingFormModel } from "../models/parking-form";
import CitationPage from "./citation-page/citation-page";
import ComplaintPage from "./complaint-page/complaint-page";
import DetailPage from "./detail-page/detail-page";

/** The Oklahoma City parking violation form. Three page groups render as one continuous tab strip in print order, each holding a single page, so add/delete affordances never come into play. */
export default function OKParkingForm(): React.JSX.Element {
    const controllers = useControllerManager();

    const controller = controllers.getFormController<OKParkingFormModel>();
    const form = useForm<OKParkingFormModel>(controller);

    return (
        <FForm id={form.id}>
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
