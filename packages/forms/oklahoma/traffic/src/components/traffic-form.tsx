import React from "react";
import { useControllerManager, useForm, FForm, FPageCollection } from "@forms/core";

import { OKTrafficFormModel } from "../models/traffic-form";
import ComplaintPage from "./complaint-page/complaint-page";
import SupplementPage from "./supplement-page/supplement-page";
import WarrantPage from "./warrant-page/warrant-page";

/** The Oklahoma City traffic citation form. Three page groups render as one continuous tab strip in print order, each holding a single page, so add/delete affordances never come into play. */
export default function OKTrafficForm(): React.JSX.Element {
    const controllers = useControllerManager();

    const controller = controllers.getFormController<OKTrafficFormModel>();
    const form = useForm<OKTrafficFormModel>(controller);

    return (
        <FForm id={form.id}>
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
