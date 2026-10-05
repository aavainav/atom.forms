import { TR310FormModel } from "../../src/models/tr310-form";
import { TR310FormSchema } from "../../src/models/tr310-form-schema";

/** Built once at module scope, since the registry is keyed by constructor. */
new TR310FormSchema();

/** Builds a form with its pages created. `initialize()` must be awaited -- it is what creates the pages. */
export function createForm(): Promise<TR310FormModel> {
    return new TR310FormModel().initialize();
}
