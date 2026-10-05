import { S438FormModel } from "../../src/models/s438-form";
import { S438FormSchema } from "../../src/models/s438-form-schema";

/** Built once at module scope, before any model, since the registry is keyed by constructor. */
new S438FormSchema();

/** Builds a form with its pages; `initialize()` also stamps the date and time of violation. */
export function createForm(): Promise<S438FormModel> {
    return new S438FormModel().initialize();
}

/** Builds a trial citation: the trial page in place of the front page, as the Trial blank form starts. */
export async function createTrialForm(): Promise<S438FormModel> {
    return (await createForm()).setCitationType("trial");
}
