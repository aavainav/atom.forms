import React from "react";
import { useForm, IControllerManager, FForm, FPageCollection } from "@forms/core";

import CollisionPage from "../../../components/collision-page/collision-page";
import NarrativePage from "../../../components/narrative-page/narrative-page";
import PersonPage from "../../../components/person-page/person-page";
import { DemoCrashFormModel } from "../models/demo-crash-form";
import UnitPage from "./unit-page/unit-page";

interface IDemoCrashFormProps {
    /** The controllers belonging to this form. The form controller owns the form model. */
    readonly controllers: IControllerManager;
}

/** Rev. 10/2026 of the demo crash report, laid out as the base: the collision, each person beside their unit, then the narrative. */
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
