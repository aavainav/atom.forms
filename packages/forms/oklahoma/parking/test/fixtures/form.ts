import { OKParkingFormModel } from "../../src/models/parking-form";
import { OKParkingFormSchema } from "../../src/models/parking-form-schema";

/** Built once at module scope, since the registry is keyed by constructor. */
new OKParkingFormSchema();

/** Builds a form with its pages created. `initialize()` must be awaited -- it is what creates the pages. */
export function createForm(): Promise<OKParkingFormModel> {
    return new OKParkingFormModel().initialize();
}
