import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { EventEmitter } from "@common/event-emitter";
import { ISectionBinding, SectionCollection, SectionCollectionDefinition, SectionModel } from "@forms/core";

import { IPassengerRowFields, PassengerRows } from "../../src/components/passenger-rows";
import { AdditionalPassengersSectionModel } from "../../src/models/narrative-page/additional-passengers-section";
import { PassengersSectionModel } from "../../src/models/person-page/passengers-section";
import { createForm } from "../fixtures/form";
import { mountWithService } from "../fixtures/mount";

/** Draws a collection's four rows, each over a binding to its own row. */
async function mountRows<TSection extends SectionModel & IPassengerRowFields>(collection: SectionCollection<TSection>, sectionDefinition: SectionCollectionDefinition<TSection>) {
    const sections = collection.getSections<TSection>();
    const rows: Array<ISectionBinding<TSection>> = sections.map((section, index) => ({
        onChanged: new EventEmitter<void>("fake-binding:changed").event,
        sectionDefinition,
        find: () => sections[index],
        get: () => sections[index],
        setValue: () => {},
        update: () => {}
    }));

    const { container } = await mountWithService(createElement(PassengerRows<TSection>, { rows }));

    return { container, sections };
}

/** Binds the four passenger rows of a real, freshly-built form's first person page. */
async function mount() {
    const page = (await createForm()).getPersonPages()[0];
    return mountRows<PassengersSectionModel>(page.getPassengersSection(), page.passengersSection);
}

/** Binds the narrative page's four additional passenger rows of a real, freshly-built form. */
async function mountAdditional() {
    const page = (await createForm()).getNarrativePage();
    return mountRows<AdditionalPassengersSectionModel>(page.getAdditionalPassengersSection(), page.additionalPassengersSection);
}

/** The input rendered for a field, by its id. */
const isClosed = (id: string | undefined) => document.getElementById(id!)?.matches(":disabled");

describe("PassengerRows", () => {
    it("renders one row per passenger", async () => {
        const { container } = await mount();

        // the name and address column nests two lines of its own in each, which are not rows
        expect(container.querySelectorAll(":scope > .f-form-stackpanel.flex-row")).toHaveLength(4);
    });

    /** A passenger's name and address are kept in parts, as a person's and a witness's are. */
    it("gives each row a box for every part of the passenger's name and address", async () => {
        const { sections } = await mount();
        const parts = (row: PassengersSectionModel) => [row.getFirstName(), row.getMiddleInitial(), row.getLastName(), row.getAddress(), row.getCity(), row.getState(), row.getZipCode()];

        expect(sections.flatMap(row => parts(row).map(field => document.getElementById(field.id!) !== null))).not.toContain(false);
    });

    /** Every box is labelled, as the paper form prints them. */
    it("labels every box in each of the four rows", async () => {
        const { container } = await mount();
        const labels = Array.from(container.querySelectorAll("label"), label => label.textContent?.trim());

        expect(labels).toHaveLength(80);
        expect(labels.slice(0, 20)).toEqual(["Person #", "Unit #", "First Name", "MI", "Last Name", "Address", "City", "State", "Zip Code", "DOB", "INJ", "Sex", "Race", "SL", "EJECT", "TRANS", "ABD", "SE", "RD", "HI"]);
    });

    /** The form numbers every passenger, in their person's unit, so both boxes are locked in the model. */
    it("closes each row's Person # and Unit # to typing", async () => {
        const { sections } = await mount();

        expect(sections.map(row => isClosed(row.getPersonNumber().id))).toEqual([true, true, true, true]);
        expect(sections.map(row => isClosed(row.getUnitNumber().id))).toEqual([true, true, true, true]);
    });

    /** On the narrative page a row's unit can't be told from where it sits, so its Unit # is not numbered. */
    it("leaves an additional passenger's Unit # open, its Person # still closed", async () => {
        const { sections } = await mountAdditional();

        expect(sections.map(row => isClosed(row.getUnitNumber().id))).toEqual([false, false, false, false]);
        expect(sections.map(row => isClosed(row.getPersonNumber().id))).toEqual([true, true, true, true]);
    });
});
