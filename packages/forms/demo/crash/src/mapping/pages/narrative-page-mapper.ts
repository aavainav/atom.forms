import { FieldMapper, FormValues, ReadOnlyFields } from "@forms/core";

import { NarrativePageModel } from "../../models/narrative-page/narrative-page";
import { IDemoCrashNarrativeData } from "../demo-crash-data";

/** Maps the narrative page to and from the report's narrative values. */
export class NarrativePageMapper extends FieldMapper {
    public extract(page: NarrativePageModel): IDemoCrashNarrativeData {
        const data: FormValues<IDemoCrashNarrativeData> = {};

        this.read(data, "diagramContent", page.getDiagramSection().getContent());
        this.read(data, "narrativeText", page.getNarrativeSection().getText());

        return data;
    }

    public populate(page: NarrativePageModel, data: IDemoCrashNarrativeData, readOnlyFields?: ReadOnlyFields<IDemoCrashNarrativeData>): NarrativePageModel {
        const diagram = page.getDiagramSection();
        const narrative = page.getNarrativeSection();

        return page
            .set(page.diagramSection, this.write(diagram, diagram.content, data, "diagramContent", readOnlyFields))
            .set(page.narrativeSection, this.write(narrative, narrative.text, data, "narrativeText", readOnlyFields));
    }
}
