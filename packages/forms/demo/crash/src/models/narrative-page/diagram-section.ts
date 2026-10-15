import { ISection, ExternalFieldModel, FieldDefinition, SectionModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface IDiagramSection extends ISection {
}

export interface IDiagramSectionModel extends IDiagramSection {
}

/** The diagram a third-party editor drew of the collision. */
export class DiagramSectionModel extends SectionModel implements IDiagramSectionModel {
    private schema: DemoCrashFormSchema = this.getSchema<DemoCrashFormSchema>();

    public readonly content: FieldDefinition<ExternalFieldModel> = this.schema.diagramFields.diagramContent;

    public getContent(): ExternalFieldModel { return this.get<ExternalFieldModel>(this.content); }
}
