import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount as mountElement } from "@common/testing";
import { EventEmitter } from "@common/event-emitter";
import { getRenderedHiddenFieldIds, ISectionBinding } from "@forms/core";

import { UnitHeaderSection } from "../../../src/components/unit-page/unit-header-section";
import { UnitHeaderSectionModel } from "../../../src/models/unit-page/unit-header-section";
import { createForm } from "../../fixtures/form";

/** Binds the unit header section of a real, freshly-built form -- its hidden id included, though nothing here should ever render it. */
async function mount() {
    const form = await createForm();
    const page = form.getUnitPages()[0];
    const section = page.getUnitHeaderSection();
    const binding: ISectionBinding<UnitHeaderSectionModel> = {
        onChanged: new EventEmitter<void>("fake-binding:changed").event,
        sectionDefinition: page.unitHeaderSection,
        find: () => section,
        get: () => section,
        setValue: () => {},
        update: () => {}
    };

    const { container } = mountElement(createElement(UnitHeaderSection, { binding }));

    return { container, section };
}

/** The input rendered for a field, by its id. */
const inputFor = (id: string | undefined) => document.getElementById(id!) as HTMLInputElement;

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
