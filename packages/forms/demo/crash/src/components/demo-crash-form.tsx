import React from "react";
import { useForm, IControllerManager, FForm, FPageCollection } from "@forms/core";

import { DemoCrashFormModel } from "../models/demo-crash-form";
import CollisionPage from "./collision-page/collision-page";
import NarrativePage from "./narrative-page/narrative-page";
import PersonPage from "./person-page/person-page";
import UnitPage from "./unit-page/unit-page";

interface IDemoCrashFormProps {
    /** The controllers belonging to this form. The form controller owns the form model. */
    readonly controllers: IControllerManager;
}

/** The demo crash report as one tab strip in print order: the collision, each person beside their unit, then the narrative. */
export default function DemoCrashForm({ controllers }: IDemoCrashFormProps): React.JSX.Element {
    const controller = controllers.getFormController<DemoCrashFormModel>();
    const form = useForm(controller);

    return (
        <FForm form={form}>
            <FPageCollection
                controllers={controllers}
                groups={[
                    { pageDefinition: form.collisionPage, children: (binding) => <CollisionPage binding={binding} /> },
                    { pageDefinition: form.personPage, children: (binding) => <PersonPage controllers={controllers} binding={binding} /> },
                    { pageDefinition: form.unitPage, children: (binding) => <UnitPage controllers={controllers} binding={binding} /> },
                    { pageDefinition: form.narrativePage, children: (binding) => <NarrativePage controllers={controllers} binding={binding} /> }
                ]}
            />
        </FForm>
    );
}
