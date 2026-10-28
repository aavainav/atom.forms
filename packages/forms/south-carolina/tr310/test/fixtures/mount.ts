import { createElement, ReactElement } from "react";
import { createServices, IMounted, mount, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { standardValueLists, ValueListService } from "@forms/value-lists";

import { ITR310Service, TR310Service } from "../../src/services";
import { tr310ValueLists } from "../../src/value-lists";

/** The form's own service over the real value lists, as the app builds it. */
export function createTR310Service(): TR310Service {
    const valueLists = new ValueListService();
    [...standardValueLists, ...tr310ValueLists].forEach(definition => valueLists.registerList(definition));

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
