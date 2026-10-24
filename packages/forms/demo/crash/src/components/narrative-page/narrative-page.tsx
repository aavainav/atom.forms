import React from "react";
import { IControllerManager, IExternalEditorController, IPageBinding } from "@forms/core";

import { NarrativePageModel } from "../../models/narrative-page/narrative-page";
import { DiagramSection } from "./diagram-section";
import { NarrativeSection } from "./narrative-section";

interface INarrativePageProps {
    /** The controllers belonging to the form this page is part of. */
    readonly controllers: IControllerManager;
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<NarrativePageModel>;
}

/** The demo crash report's narrative page: the officer's account, and the diagram. */
export default function NarrativePage({ controllers, binding }: INarrativePageProps): React.JSX.Element {
    const page = binding.get();

    return (
        <>
            <NarrativeSection binding={binding.getSection(page.narrativeSection)} />
            <DiagramSection binding={binding.getSection(page.diagramSection)} controller={controllers.getController(IExternalEditorController)} />
        </>
    );
}
