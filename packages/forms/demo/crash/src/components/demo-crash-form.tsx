import React from "react";
import { useControllerManager, useControllerState, IFormController, FForm, FPageCollection } from "@forms/core";

import { DemoCrashFormModel } from "../models/demo-crash-form";
import CollisionPage from "./collision-page/collision-page";
import NarrativePage from "./narrative-page/narrative-page";
import PersonPage from "./person-page/person-page";
import UnitPage from "./unit-page/unit-page";

/** The demo crash report as one tab strip in print order: the collision, each person beside their unit, then the narrative. */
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
