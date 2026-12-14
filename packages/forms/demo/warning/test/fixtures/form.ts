import { FormModel } from "@forms/core";

import { DemoWarningFormModel } from "../../src/models/demo-warning-form";
import { DemoWarningFormSchema } from "../../src/models/demo-warning-schema";

/** Built once at module scope, since the registry is keyed by constructor. */
new DemoWarningFormSchema();

/** The warning's schema, for what needs its definitions. */
export const schema = FormModel.getSchema<DemoWarningFormSchema>(DemoWarningFormModel);

/** Builds a form with its page created. `initialize()` must be awaited -- it is what creates the page. */
export function createForm(): Promise<DemoWarningFormModel> {
    return new DemoWarningFormModel().initialize();
}
