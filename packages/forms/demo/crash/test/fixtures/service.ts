import { standardValueLists, IChildValueListOption, IValueListDefinition, IValueListOption, IValueListService, ValueListService } from "@forms/value-lists";

import { demoCrashValueLists } from "../../src/revisions/2026-10/value-lists";
import { DemoCrashService } from "../../src/services/demo-crash";

/** The real value lists: the national ones and the report's own, Rev. 10/2026's holding the base's too. */
export function createValueLists(): ValueListService {
    const valueLists = new ValueListService();
    [...standardValueLists, ...demoCrashValueLists].forEach(definition => valueLists.registerList(definition));

    return valueLists;
}

/** The report's real list definitions, each answering the codes 1 and 2 described by its own id, so a box shows which list it drew from. */
export function createStandInLists(): ValueListService {
    const valueLists = new ValueListService();
    // the real id and parent, so a child box still waits for its parent
    [...standardValueLists, ...demoCrashValueLists].forEach(definition => valueLists.registerList({ ...definition, load: async () => [1, 2].map(index => standInOption(definition, index)) }));

    return valueLists;
}

/** The form's own service over the real value lists, as the app builds it. */
export function createDemoCrashService(valueLists: IValueListService = createValueLists()): DemoCrashService {
    return new DemoCrashService(valueLists);
}

/** The description of a list's stand-in option at the given place: the list's id, so a picked option names its list. */
export function standInDescription(list: string, index = 1): string {
    return `${list} ${index}`;
}

/** A list's stand-in option at the given place, hung off its parent's option at the same place; the codes are the real 1 and 2, so a box gated on a "1" opens as it would. */
function standInOption({ id, parentId }: IValueListDefinition, index: number): IValueListOption | IChildValueListOption {
    const option = { value: String(index), description: standInDescription(id, index) };
    return parentId ? { ...option, parentValue: String(index) } : option;
}
