import { standardValueLists, IValueListDefinition, IValueListOption, IValueListService, ValueListService } from "@forms/value-lists";

import { S438CitationService } from "../../src/services/s438-citation";
import { s438ValueLists } from "../../src/value-lists";

/** The real value lists: the national ones and the citation's own. */
export function createValueLists(): ValueListService {
    const valueLists = new ValueListService();
    [...standardValueLists, ...s438ValueLists].forEach(definition => valueLists.registerList(definition));

    return valueLists;
}

/** The citation's real list definitions, each answering the codes 1 and 2 described by its own id, so a box shows which list it drew from. */
export function createStandInLists(): ValueListService {
    const valueLists = new ValueListService();
    [...standardValueLists, ...s438ValueLists].forEach(definition => valueLists.registerList({ ...definition, load: async () => [1, 2].map(index => standInOption(definition, index)) }));

    return valueLists;
}

/** The citation's own service over the real value lists, as the app builds it. */
export function createS438CitationService(valueLists: IValueListService = createValueLists()): S438CitationService {
    return new S438CitationService(valueLists);
}

/** The description of a list's stand-in option at the given place: the list's id, so a picked option names its list. */
export function standInDescription(list: string, index = 1): string {
    return `${list} ${index}`;
}

/** A list's stand-in option at the given place. */
function standInOption({ id }: IValueListDefinition, index: number): IValueListOption {
    return { value: String(index), description: standInDescription(id, index) };
}
