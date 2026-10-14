import React from "react";
import { useForm, IControllerManager, FForm, FPageCollection } from "@forms/core";

import { DemoCitationFormModel } from "../models/demo-citation-form";
import CitationPage from "./citation-page/citation-page";
import NoticePage from "./notice-page/notice-page";

interface IDemoCitationFormProps {
    /** The controllers belonging to this form. The form controller owns the form model. */
    readonly controllers: IControllerManager;
}

/** The demo citation: its citation pages, one per violation, then the notice page, as one tab strip in print order. */
export default function DemoCitationForm({ controllers }: IDemoCitationFormProps): React.JSX.Element {
    const controller = controllers.getFormController<DemoCitationFormModel>();
    const form = useForm(controller);

    return (
        <FForm form={form}>
            <FPageCollection
                controllers={controllers}
                groups={[
                    {
                        pageDefinition: form.citationPage,
                        children: (binding) => <CitationPage controllers={controllers} binding={binding} />
                    },
                    {
                        pageDefinition: form.noticePage,
                        children: (binding) => <NoticePage binding={binding} />
                    }
                ]}
            />
        </FForm>
    );
}
