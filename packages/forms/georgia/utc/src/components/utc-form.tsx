import React from "react";
import { useControllerManager, useForm, FForm, FPageCollection } from "@forms/core";

import { GAUTCFormModel } from "../models/utc-form";
import CitationPage from "./citation-page/citation-page";
import CourtPage from "./court-page/court-page";

/** The Georgia uniform traffic citation, summons, and accusation. Both page groups render as one continuous tab strip in print order -- citation face, then the court copy's reverse -- each holding a single page, so add/delete affordances never come into play. */
export default function GAUTCForm(): React.JSX.Element {
    const controllers = useControllerManager();

    const controller = controllers.getFormController<GAUTCFormModel>();
    const form = useForm<GAUTCFormModel>(controller);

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
                        pageDefinition: form.courtPage,
                        children: (binding) => <CourtPage binding={binding} />
                    }
                ]}
            />
        </FForm>
    );
}
