import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { EventEmitter } from "@common/event-emitter";
import { ISectionCollectionBinding, OptionFieldModel, StringFieldModel } from "@forms/core";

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

    const { container } = await mountWithService(createElement(WitnessSection, { binding }), { getStateOptions: async () => [] });

    return { container, headerSection: collection.getSections<WitnessSectionModel>()[0] };
}

describe("WitnessSection", () => {
    it("prints each column's label once, in a header row, instead of repeating it on every witness row", async () => {
        const { container, headerSection } = await mount();

        const rows = container.querySelectorAll(".f-form-stackpanel.flex-row");
        const headerLabels = Array.from(rows[0].querySelectorAll(".f-label")).map(element => element.textContent);

        expect(headerLabels).toEqual([
            headerSection.get<StringFieldModel>(headerSection.type).label,
            headerSection.get<StringFieldModel>(headerSection.firstName).label,
            headerSection.get<StringFieldModel>(headerSection.middleInitial).label,
            headerSection.get<StringFieldModel>(headerSection.lastName).label,
            headerSection.get<StringFieldModel>(headerSection.address).label,
            headerSection.get<StringFieldModel>(headerSection.city).label,
            headerSection.get<OptionFieldModel>(headerSection.state).label,
            headerSection.get<StringFieldModel>(headerSection.zipCode).label,
            headerSection.get<StringFieldModel>(headerSection.telephone).label,
            headerSection.get<StringFieldModel>(headerSection.propertyDamageAmount).label,
            headerSection.get<StringFieldModel>(headerSection.propertyDamageDescription).label
        ]);
    });

    it("renders one header row plus one row per witness, four in total", async () => {
        const { container } = await mount();

        expect(container.querySelectorAll(".f-form-stackpanel.flex-row")).toHaveLength(4);
    });

    it("renders none of the three data rows with their own label", async () => {
        const { container } = await mount();

        expect(container.querySelectorAll("label")).toHaveLength(0);
    });
});
