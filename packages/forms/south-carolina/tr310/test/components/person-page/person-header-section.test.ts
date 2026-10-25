import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { EventEmitter } from "@common/event-emitter";
import { getRenderedHiddenFieldIds, ISectionBinding } from "@forms/core";

import { PersonHeaderSection } from "../../../src/components/person-page/person-header-section";
import { PersonHeaderSectionModel } from "../../../src/models/person-page/person-header-section";
import { createForm } from "../../fixtures/form";
import { mountWithService } from "../../fixtures/mount";

/** Binds the person header section of a real, freshly-built form -- its hidden id included, though nothing here should ever render it. */
async function mount() {
    const form = await createForm();
    const page = form.getPersonPages()[0];
    const section = page.getPersonHeaderSection();
    const binding: ISectionBinding<PersonHeaderSectionModel> = {
        onChanged: new EventEmitter<void>("fake-binding:changed").event,
        sectionDefinition: page.personHeaderSection,
        find: () => section,
        get: () => section,
        setValue: () => {},
        update: () => {}
    };

    const { container } = await mountWithService(createElement(PersonHeaderSection, { binding }), { getPersonTypeOptions: async () => [] });

    return { container, section };
}

/** The input rendered for a field, by its id. */
const inputFor = (id: string | undefined) => document.getElementById(id!) as HTMLInputElement;

describe("PersonHeaderSection", () => {
    /** Guards that the hidden `personId` is never rendered. */
    it("renders nothing under any of the section's hidden fields", async () => {
        const { container, section } = await mount();

        expect(getRenderedHiddenFieldIds(container, section)).toEqual([]);
    });

    /** The form numbers its people and units. */
    it("shows the Person # and Unit # closed to typing", async () => {
        const { section } = await mount();

        expect(inputFor(section.getPersonNumber().id).disabled).toBe(true);
        expect(inputFor(section.getUnitNumber().id).disabled).toBe(true);
    });
});
