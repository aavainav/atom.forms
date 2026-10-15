import { FormModel } from "@forms/core";

import { DemoCrashFormModel } from "../../../../src/revisions/2026-10/models/demo-crash-form";
import { DemoCrashFormSchema } from "../../../../src/revisions/2026-10/models/demo-crash-schema";

/** Built once at module scope, since the form class finds its definition by constructor. */
new DemoCrashFormSchema();

/** Rev. 10/2026's schema, for what needs the edition's own definitions. */
export const schema = FormModel.getSchema<DemoCrashFormSchema>(DemoCrashFormModel);

/** Builds a Rev. 10/2026 report with its pages created. */
export function createForm(): Promise<DemoCrashFormModel> {
    return new DemoCrashFormModel().initialize();
}
