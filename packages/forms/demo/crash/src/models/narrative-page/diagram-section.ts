import { ISection, ExternalFieldModel, FieldDefinition, FormModel, SectionModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface IDiagramSection extends ISection {
}

export interface IDiagramSectionModel extends IDiagramSection {
}

/** The diagram a third-party editor drew of the collision. */
export class DiagramSectionModel extends SectionModel implements IDiagramSectionModel {
    private schema: DemoCrashFormSchema = FormModel.getSchema<DemoCrashFormSchema>(DiagramSectionModel);

    public readonly content: FieldDefinition<ExternalFieldModel> = this.schema.diagramFields.diagramContent;

    public getContent(): ExternalFieldModel { return this.get<ExternalFieldModel>(this.content); }
}
