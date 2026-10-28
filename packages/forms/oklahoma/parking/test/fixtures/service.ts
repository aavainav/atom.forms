import { standardValueLists, ValueListService } from "@forms/value-lists";

import { OKParkingService } from "../../src/services/parking";
import { okParkingValueLists } from "../../src/value-lists";

/** The form's own service over the real value lists, as the app builds it. */
export function createOKParkingService(): OKParkingService {
    const valueLists = new ValueListService();
    [...standardValueLists, ...okParkingValueLists].forEach(definition => valueLists.registerList(definition));

    return new OKParkingService(valueLists);
}
