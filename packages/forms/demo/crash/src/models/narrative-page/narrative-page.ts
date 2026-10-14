import { FormModel, PageModel, SectionDefinition } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";
import { DiagramSectionModel } from "./diagram-section";
import { NarrativeSectionModel } from "./narrative-section";

export interface INarrativePage {
}

export interface INarrativePageModel extends INarrativePage {
}

/** The demo crash report's narrative page, once per report: the officer's account, and the diagram. */
export class NarrativePageModel extends PageModel implements INarrativePageModel {
    private schema: DemoCrashFormSchema = FormModel.getSchema<DemoCrashFormSchema>(NarrativePageModel);

    public readonly narrativeSection: SectionDefinition<NarrativeSectionModel> = this.schema.narrativeSection;
    public readonly diagramSection: SectionDefinition<DiagramSectionModel> = this.schema.diagramSection;

    public getDiagramSection(): DiagramSectionModel { return this.get<DiagramSectionModel>(this.diagramSection); }
    public getNarrativeSection(): NarrativeSectionModel { return this.get<NarrativeSectionModel>(this.narrativeSection); }
}
