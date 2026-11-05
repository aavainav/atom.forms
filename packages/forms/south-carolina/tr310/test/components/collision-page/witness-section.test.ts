import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { EventEmitter } from "@common/event-emitter";
import { ISectionCollectionBinding } from "@forms/core";

import { WitnessSection } from "../../../src/components/collision-page/witness-section";
import { WitnessSectionModel } from "../../../src/models/collision-page/witness-section";
import { createForm } from "../../fixtures/form";
import { mountWithService } from "../../fixtures/mount";

/** Binds the three witness rows of a real, freshly-built form's collision page. */
async function mount() {
    const form = await createForm();
    const page = form.getCollisionPage();
    const collection = page.getWitnessSection();
    const binding: ISectionCollectionBinding<WitnessSectionModel> = {
        onChanged: new EventEmitter<void>("fake-binding:changed").event,
        sectionDefinition: page.witnessSection,
        find: () => collection,
        get: () => collection,
        getSection: (index) => ({
            onChanged: new EventEmitter<void>("fake-binding:changed").event,
            sectionDefinition: page.witnessSection,
            find: () => collection.getSections<WitnessSectionModel>()[index],
            get: () => collection.getSections<WitnessSectionModel>()[index],
            setValue: () => {},
            update: () => {}
        }),
        update: () => {}
    };

    const { container } = await mountWithService(createElement(WitnessSection, { binding }));

    return { container };
}

describe("WitnessSection", () => {
    it("renders one row per witness, three in total", async () => {
        const { container } = await mount();

        expect(container.querySelectorAll(".f-form-stackpanel.flex-row")).toHaveLength(3);
    });

    /** Every box but W/P is labelled, as the paper form prints them. */
    it("labels every box in each row but the W/P box", async () => {
        const { container } = await mount();
        const labels = Array.from(container.querySelectorAll("label"), label => label.textContent?.trim());

        expect(labels).toHaveLength(30);
        expect(labels.slice(0, 10)).toEqual(["First Name", "MI", "Last Name", "Address", "City", "State", "Zip Code", "Telephone", "Prop. Dmg. Amount", "Prop. Dmg. Description"]);
    });
});
