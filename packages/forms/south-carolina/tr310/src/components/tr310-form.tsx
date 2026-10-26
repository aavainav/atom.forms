import React from "react";
import { useControllerManager, useControllerState, IFormController, FForm, FPageCollection } from "@forms/core";

import { TR310FormModel } from "../models/tr310-form";
import CollisionPage from "./collision-page/collision-page";
import PersonPage from "./person-page/person-page";
import UnitPage from "./unit-page/unit-page";
import NarrativePage from "./narrative-page/narrative-page";

/** The TR-310 traffic collision report. Four page groups render as one continuous tab strip in print order, the person and unit groups woven into pairs by their link -- each person, then their unit -- since a person and their unit are added together; collision and narrative are one each. */
export default function TR310Form(): React.JSX.Element {
    const controllers = useControllerManager();

    // only the id: the pages and sections follow their own changes, so the root redraws only for a different form
    const formId = useControllerState<IFormController, string | undefined>(IFormController, formController => formController.form.id);
    // read for its page definitions, which never change for the life of a form
    const form = controllers.getFormController<TR310FormModel>().form;

    return (
        <FForm id={formId}>
            <FPageCollection
                groups={[
                    {
                        pageDefinition: form.collisionPage,
                        children: (binding) => (
                            <CollisionPage binding={binding} />
                        )
                    },
                    {
                        pageDefinition: form.personPage,
                        children: (binding) => (
                            <PersonPage binding={binding} />
                        )
                    },
                    {
                        pageDefinition: form.unitPage,
                        children: (binding) => (
                            <UnitPage binding={binding} />
                        )
                    },
                    {
                        pageDefinition: form.narrativePage,
                        children: (binding) => (
                            <NarrativePage binding={binding} />
                        )
                    }
                ]}
            />
        </FForm>
    );
}
