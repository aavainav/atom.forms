import { CATALOG_IDENTITY } from "../module";
import { DemoCrashMapper, IDemoCrashData } from "../mapping";
import { DemoCrashFormBase } from "./demo-crash-form-base";

/** Rev. 07/2024 of the demo crash report, its first edition. */
export class DemoCrashFormModel extends DemoCrashFormBase<IDemoCrashData> {
    public readonly mapper: DemoCrashMapper = new DemoCrashMapper();
    public readonly version: string = CATALOG_IDENTITY.version;
}
