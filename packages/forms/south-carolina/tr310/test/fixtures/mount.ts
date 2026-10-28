import { createElement, ReactElement } from "react";
import { createServices, IMounted, mount, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { standardValueLists, IChildValueListOption, IValueListDefinition, IValueListOption, IValueListService, ValueListService } from "@forms/value-lists";

import { ITR310Service, TR310Service } from "../../src/services";
import { tr310ValueLists } from "../../src/value-lists";

/** The real value lists: the national ones and the report's own. */
export function createValueLists(): ValueListService {
    const valueLists = new ValueListService();
    [...standardValueLists, ...tr310ValueLists].forEach(definition => valueLists.registerList(definition));

    return valueLists;
}

/** The report's real list definitions, each answering the codes 1 and 2 described by its own id, so a box shows which list it drew from. */
export function createStandInLists(): ValueListService {
    const valueLists = new ValueListService();
    // the real id and parent, so a child box still waits for its parent
    [...standardValueLists, ...tr310ValueLists].forEach(definition => valueLists.registerList({ ...definition, load: async () => [1, 2].map(index => standInOption(definition, index)) }));

    return valueLists;
}

/** The form's own service over the real value lists, as the app builds it. */
export function createTR310Service(valueLists: IValueListService = createValueLists()): TR310Service {
    return new TR310Service(valueLists);
}

/** Draws a TR-310 component with the form's real service, and lets the coded boxes' options load. */
export async function mountWithService(element: ReactElement): Promise<IMounted> {
    const service = createTR310Service();
    const mounted = mount(createElement(ServicesContext.Provider, { value: createServices(registration => registration.registerInstance(ITR310Service, service)) }, element));

    // a coded box loads its options after the first render, even from a load() that resolves at once
    await settle();

    return mounted;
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
