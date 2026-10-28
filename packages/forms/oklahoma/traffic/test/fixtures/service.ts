import { standardValueLists, ValueListService } from "@forms/value-lists";

import { OKTrafficService } from "../../src/services/traffic";
import { okTrafficValueLists } from "../../src/value-lists";

/** The form's own service over the real value lists, as the app builds it. */
export function createOKTrafficService(): OKTrafficService {
    const valueLists = new ValueListService();
    [...standardValueLists, ...okTrafficValueLists].forEach(definition => valueLists.registerList(definition));

    return new OKTrafficService(valueLists);
}
