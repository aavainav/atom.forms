import { DemoCitationFormModel } from "../../src/models/demo-citation-form";
import { DemoCitationFormSchema } from "../../src/models/demo-citation-schema";

/** Built once at module scope, since the registry is keyed by constructor. */
new DemoCitationFormSchema();

/** Builds a form with its pages created. `initialize()` must be awaited -- it is what creates the pages. */
export function createForm(): Promise<DemoCitationFormModel> {
    return new DemoCitationFormModel().initialize();
}
