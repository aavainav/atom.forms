import { ISection, FieldDefinition, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCrashFormSchema } from "../demo-crash-schema";

export interface INarrativeSection extends ISection {
}

export interface INarrativeSectionModel extends INarrativeSection {
}

/** The officer's account of the collision. */
export class NarrativeSectionModel extends SectionModel implements INarrativeSectionModel {
    private schema: DemoCrashFormSchema = this.getSchema<DemoCrashFormSchema>();

    public readonly text: FieldDefinition<StringFieldModel> = this.schema.narrativeFields.narrativeText;

    public getText(): StringFieldModel { return this.get<StringFieldModel>(this.text); }
}
