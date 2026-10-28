import { standardValueLists, ValueListService } from "@forms/value-lists";

import { DemoCitationService } from "../../src/services/demo-citation";
import { demoCitationValueLists } from "../../src/value-lists";

/** The form's own service over the real value lists, as the app builds it. */
export function createDemoCitationService(): DemoCitationService {
    const valueLists = new ValueListService();
    [...standardValueLists, ...demoCitationValueLists].forEach(definition => valueLists.registerList(definition));

    return new DemoCitationService(valueLists);
}
