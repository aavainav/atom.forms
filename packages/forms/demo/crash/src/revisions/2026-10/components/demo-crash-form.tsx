import React from "react";
import { useControllerManager, useControllerState, IFormController, FForm, FPageCollection } from "@forms/core";

import CollisionPage from "../../../components/collision-page/collision-page";
import NarrativePage from "../../../components/narrative-page/narrative-page";
import PersonPage from "../../../components/person-page/person-page";
import { DemoCrashFormModel } from "../models/demo-crash-form";
import UnitPage from "./unit-page/unit-page";

/** Rev. 10/2026 of the demo crash report, laid out as the base: the collision, each person beside their unit, then the narrative. */
export default function DemoCrashForm(): React.JSX.Element {
    const controllers = useControllerManager();

    // only the id: the pages and sections follow their own changes, so the root redraws only for a different form
    const formId = useControllerState<IFormController, string | undefined>(IFormController, formController => formController.form.id);
    // read for its page definitions, which never change for the life of a form
    const form = controllers.getFormController<DemoCrashFormModel>().form;

    return (
        <FForm id={formId}>
            <FPageCollection
                groups={[
                    { pageDefinition: form.collisionPage, children: (binding) => <CollisionPage binding={binding} /> },
                    { pageDefinition: form.personPage, children: (binding) => <PersonPage binding={binding} /> },
                    { pageDefinition: form.unitPage, children: (binding) => <UnitPage binding={binding} /> },
                    { pageDefinition: form.narrativePage, children: (binding) => <NarrativePage binding={binding} /> }
                ]}
            />
        </FForm>
    );
}
