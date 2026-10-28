import { standardValueLists, ValueListService } from "@forms/value-lists";

import { DemoCrashService } from "../../src/services/demo-crash";
import { demoCrashValueLists } from "../../src/value-lists";

/** The form's own service over the real value lists, as the app builds it. */
export function createDemoCrashService(): DemoCrashService {
    const valueLists = new ValueListService();
    [...standardValueLists, ...demoCrashValueLists].forEach(definition => valueLists.registerList(definition));

    return new DemoCrashService(valueLists);
}
