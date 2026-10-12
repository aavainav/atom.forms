import { createElement, ReactElement } from "react";
import { fakeServices, mount, settle, IMounted } from "@common/testing";
import { ServicesContext } from "@common/react";

import { ITR310Service } from "../../src/services";

/** Draws a TR-310 component with the form's service answering only what it is given, and lets the coded boxes' options load. */
export async function mountWithService(element: ReactElement, service: Partial<ITR310Service> = {}): Promise<IMounted> {
    const mounted = mount(createElement(ServicesContext.Provider, { value: fakeServices([[ITR310Service, service]]) }, element));

    // a coded box loads its options after the first render, even from a load() that resolves at once
    await settle();

    return mounted;
}
