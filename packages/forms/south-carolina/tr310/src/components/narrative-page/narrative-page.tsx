import React from "react";
import { useControllerManager, IExternalEditorController, IPageBinding } from "@forms/core";

import { NarrativePageModel } from "../../models/narrative-page/narrative-page";

import { NarrativeHeaderSection } from "./narrative-header-section";
import { NarrativeSection } from "./narrative-section";
import { DiagramSection } from "./diagram-section";
import { AdditionalPassengersSection } from "./additional-passengers-section";
import { NarrativeOfficerSection } from "./narrative-officer-section";

interface INarrativePageProps {
    /** Binds this page instance to the form controller. */
    readonly binding: IPageBinding<NarrativePageModel>;
}

/** Defines the narrative page of the TR-310, carrying the officer's account, the diagram, and the passengers that did not fit on a person page. */
export default function NarrativePage({ binding }: INarrativePageProps): React.JSX.Element {
    const controllers = useControllerManager();
    const page = binding.get();

    return (
        <>
            <NarrativeHeaderSection binding={binding.getSection(page.narrativeHeaderSection)} />
            <NarrativeSection binding={binding.getSection(page.narrativeSection)} />
            <DiagramSection binding={binding.getSection(page.diagramSection)} controller={controllers.getController<IExternalEditorController>(IExternalEditorController)} />
            <AdditionalPassengersSection binding={binding.getSectionCollection(page.additionalPassengersSection)} />
            <NarrativeOfficerSection binding={binding.getSection(page.narrativeOfficerSection)} />
        </>
    );
}
