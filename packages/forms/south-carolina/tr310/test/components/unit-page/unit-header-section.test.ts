import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { getRenderedHiddenFieldIds, ISectionBinding } from "@forms/core";

import { UnitHeaderSection } from "../../../src/components/unit-page/unit-header-section";
import { UnitHeaderSectionModel } from "../../../src/models/unit-page/unit-header-section";
import { createForm } from "../../fixtures/form";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mounted: Array<() => void> = [];

/** Binds the unit header section of a real, freshly-built form -- its hidden id included, though nothing here should ever render it. */
async function mount() {
    const form = await createForm();
    const page = form.getUnitPages()[0];
    const section = page.getUnitHeaderSection();
    const binding: ISectionBinding<UnitHeaderSectionModel> = {
        sectionDefinition: page.unitHeaderSection,
        get: () => section,
        setValue: () => {},
        update: () => {}
    };

    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);

    act(() => root.render(createElement(UnitHeaderSection, { binding })));
    mounted.push(() => { act(() => root.unmount()); container.remove(); });

    return { container, section };
}

/** The input rendered for a field, by its id. */
const inputFor = (id: string | undefined) => document.getElementById(id!) as HTMLInputElement;

afterEach(() => {
    mounted.splice(0).forEach(unmount => unmount());
});

describe("UnitHeaderSection", () => {
    /** Guards that the hidden `unitId` is never rendered. */
    it("renders nothing under any of the section's hidden fields", async () => {
        const { container, section } = await mount();

        expect(getRenderedHiddenFieldIds(container, section)).toEqual([]);
    });

    /** The form numbers its units. */
    it("shows the Unit # closed to typing", async () => {
        const { section } = await mount();

        expect(inputFor(section.getUnitNumber().id).disabled).toBe(true);
    });
});
