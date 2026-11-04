import React from "react";
import { useControllerManager, useControllerState, IFormController, FForm, FPageCollection } from "@forms/core";

import { DemoWarningFormModel } from "../models/demo-warning-form";
import WarningPage from "./warning-page/warning-page";

/** The demo warning: its one page. */
export default function DemoWarningForm(): React.JSX.Element {
    const controllers = useControllerManager();

    // only the id: the page and sections follow their own changes, so the root redraws only for a different form
    const formId = useControllerState<IFormController, string | undefined>(IFormController, formController => formController.form.id);
    // read for its page definition, which never changes for the life of a form
    const form = controllers.getFormController<DemoWarningFormModel>().form;

    return (
        <FForm id={formId}>
            <FPageCollection
                groups={[
                    {
                        pageDefinition: form.warningPage,
                        children: (binding) => <WarningPage binding={binding} />
                    }
                ]}
            />
        </FForm>
    );
}
