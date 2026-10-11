import { ExternalFieldModel, FieldDefinition, FormModel, ISection, SectionModel } from "@forms/core";
import { TR310FormSchema } from "../tr310-form-schema";

export interface IDiagramSection extends ISection {
}

export interface IDiagramSectionModel extends IDiagramSection {
}

/** Represents the model for the collision diagram, which a third-party diagram editor the host opens makes. */
export class DiagramSectionModel extends SectionModel implements IDiagramSectionModel {
    private schema: TR310FormSchema = FormModel.getSchema<TR310FormSchema>(DiagramSectionModel);

    public readonly content: FieldDefinition<ExternalFieldModel> = this.schema.diagramFields.diagramContent;

    public getContent(): ExternalFieldModel { return this.get<ExternalFieldModel>(this.content); }
}
