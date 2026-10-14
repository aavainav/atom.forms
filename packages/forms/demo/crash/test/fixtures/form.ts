import { DemoCrashFormModel } from "../../src/models/demo-crash-form";
import { DemoCrashFormSchema } from "../../src/models/demo-crash-schema";

/** Built once at module scope, since the registry is keyed by constructor. */
new DemoCrashFormSchema();

/** Builds a report with its pages created. `initialize()` must be awaited -- it is what creates the pages. */
export function createForm(): Promise<DemoCrashFormModel> {
    return new DemoCrashFormModel().initialize();
}
