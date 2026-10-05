import { GAUTCFormModel } from "../../src/models/utc-form";
import { GAUTCFormSchema } from "../../src/models/utc-form-schema";

/** Built once at module scope, since the registry is keyed by constructor. */
new GAUTCFormSchema();

/** Builds a form with its pages created. `initialize()` must be awaited -- it is what creates the pages. */
export function createForm(): Promise<GAUTCFormModel> {
    return new GAUTCFormModel().initialize();
}
