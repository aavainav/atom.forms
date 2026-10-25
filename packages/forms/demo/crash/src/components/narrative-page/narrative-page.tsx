import React from "react";
import { useControllerManager, IExternalEditorController, IPageBinding } from "@forms/core";

import { NarrativePageModel } from "../../models/narrative-page/narrative-page";
import { DiagramSection } from "./diagram-section";
import { NarrativeSection } from "./narrative-section";

interface INarrativePageProps {
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<NarrativePageModel>;
}

/** The demo crash report's narrative page: the officer's account, and the diagram. */
export default function NarrativePage({ binding }: INarrativePageProps): React.JSX.Element {
    const controllers = useControllerManager();

    const page = binding.get();

    return (
        <>
            <NarrativeSection binding={binding.getSection(page.narrativeSection)} />
            <DiagramSection binding={binding.getSection(page.diagramSection)} controller={controllers.getController<IExternalEditorController>(IExternalEditorController)} />
        </>
    );
}
