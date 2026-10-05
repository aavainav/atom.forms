import { OKTrafficFormModel } from "../../src/models/traffic-form";
import { OKTrafficFormSchema } from "../../src/models/traffic-form-schema";

/** Built once at module scope, since the registry is keyed by constructor. */
new OKTrafficFormSchema();

/** Builds a form with its pages created. `initialize()` must be awaited -- it is what creates the pages. */
export function createForm(): Promise<OKTrafficFormModel> {
    return new OKTrafficFormModel().initialize();
}
