import { PublicContactOrWarningFormModel } from "../../src/models/public-contact-or-warning-form";
import { PublicContactOrWarningFormSchema } from "../../src/models/public-contact-or-warning-form-schema";

/** Built once at module scope, since the definition registry is keyed by constructor. */
new PublicContactOrWarningFormSchema();

/** Builds a form with its pages created. `initialize()` must be awaited -- it is what creates the pages. */
export function createForm(): Promise<PublicContactOrWarningFormModel> {
    return new PublicContactOrWarningFormModel().initialize();
}
