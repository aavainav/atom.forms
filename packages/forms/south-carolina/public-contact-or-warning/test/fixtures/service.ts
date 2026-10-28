import { standardValueLists, IChildValueListOption, IValueListDefinition, IValueListOption, IValueListService, ValueListService } from "@forms/value-lists";

import { PublicContactOrWarningService } from "../../src/services/public-contact-or-warning";
import { publicContactOrWarningValueLists } from "../../src/value-lists";

/** The real value lists: the national ones and the form's own. */
export function createValueLists(): ValueListService {
    const valueLists = new ValueListService();
    [...standardValueLists, ...publicContactOrWarningValueLists].forEach(definition => valueLists.registerList(definition));

    return valueLists;
}

/** The form's real list definitions, each answering the codes 1 and 2 described by its own id, so a box shows which list it drew from. */
export function createStandInLists(): ValueListService {
    const valueLists = new ValueListService();
    // the real id and parent, so a child box still waits for its parent
    [...standardValueLists, ...publicContactOrWarningValueLists].forEach(definition => valueLists.registerList({ ...definition, load: async () => [1, 2].map(index => standInOption(definition, index)) }));

    return valueLists;
}

/** The form's own service over the real value lists, as the app builds it. */
export function createPublicContactOrWarningService(valueLists: IValueListService = createValueLists()): PublicContactOrWarningService {
    return new PublicContactOrWarningService(valueLists);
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
