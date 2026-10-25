import React from "react";
import { useControllerManager, useForm, FForm, FPageCollection } from "@forms/core";

import { PublicContactOrWarningFormModel } from "../models/public-contact-or-warning-form";
import RecordPage from "./record-page/record-page";

/** Defines the public contact/warning form. */
export default function PublicContactOrWarningForm(): React.JSX.Element {
    const controllers = useControllerManager();

    const controller = controllers.getFormController<PublicContactOrWarningFormModel>();
    const form = useForm(controller);

    return (
        <FForm id={form.id}>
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
