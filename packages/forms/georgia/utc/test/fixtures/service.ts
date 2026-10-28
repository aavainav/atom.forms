import { standardValueLists, ValueListService } from "@forms/value-lists";

import { GAUTCService } from "../../src/services/utc";
import { gaUtcValueLists } from "../../src/value-lists";

/** The form's own service over the real value lists, as the app builds it. */
export function createGAUTCService(): GAUTCService {
    const valueLists = new ValueListService();
    [...standardValueLists, ...gaUtcValueLists].forEach(definition => valueLists.registerList(definition));

    return new GAUTCService(valueLists);
}
