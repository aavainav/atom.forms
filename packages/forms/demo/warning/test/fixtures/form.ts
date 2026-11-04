import { DemoWarningFormModel } from "../../src/models/demo-warning-form";
import { DemoWarningFormSchema } from "../../src/models/demo-warning-schema";

/** Built once at module scope, since the registry is keyed by constructor. */
new DemoWarningFormSchema();

/** Builds a form with its page created. `initialize()` must be awaited -- it is what creates the page. */
export function createForm(): Promise<DemoWarningFormModel> {
    return new DemoWarningFormModel().initialize();
}
