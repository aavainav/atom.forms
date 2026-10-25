import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { EventEmitter } from "@common/event-emitter";
import { ISectionBinding, OptionFieldModel, StringFieldModel } from "@forms/core";

import { PassengerRows } from "../../src/components/passenger-rows";
import { PassengersSectionModel } from "../../src/models/person-page/passengers-section";
import { createForm } from "../fixtures/form";
import { mountWithService } from "../fixtures/mount";

/** Binds the four passenger rows of a real, freshly-built form's first person page. */
async function mount(canTypeUnitNumber?: boolean) {
    const form = await createForm();
    const page = form.getPersonPages()[0];
    const sections = page.getPassengersSection().getSections<PassengersSectionModel>();
    const rows: Array<ISectionBinding<PassengersSectionModel>> = sections.map((section, index) => ({
        onChanged: new EventEmitter<void>("fake-binding:changed").event,
        sectionDefinition: page.passengersSection,
        find: () => sections[index],
        get: () => sections[index],
        setValue: () => {},
        update: () => {}
    }));

    const noOptions = async () => [];
    const { container } = await mountWithService(createElement(PassengerRows, { canTypeUnitNumber, rows }), {
        getAirBagDeploymentOptions: noOptions,
        getEjectionOptions: noOptions,
        getGenderOptions: noOptions,
        getHeadInjuryOptions: noOptions,
        getInjuryStatusOptions: noOptions,
        getMedicalFacilityTransportOptions: noOptions,
        getRestraintDeviceOptions: noOptions,
        getSafetyEquipmentUseOptions: noOptions,
        getStateOptions: noOptions
    });

    return { container, headerSection: sections[0], sections };
}

/** The input rendered for a field, by its id. */
const inputFor = (id: string | undefined) => document.getElementById(id!) as HTMLInputElement;

describe("PassengerRows", () => {
    it("prints each column's label once, in a header row, instead of repeating it on every passenger row", async () => {
        const { container, headerSection } = await mount();

        const rows = container.querySelectorAll(":scope > .f-form-stackpanel.flex-row");
        const headerLabels = Array.from(rows[0].querySelectorAll(".f-label")).map(element => element.textContent);

        expect(headerLabels).toEqual([
            headerSection.get<StringFieldModel>(headerSection.personNumber).label,
            headerSection.get<StringFieldModel>(headerSection.unitNumber).label,
            headerSection.get<StringFieldModel>(headerSection.firstName).label,
            headerSection.get<StringFieldModel>(headerSection.middleInitial).label,
            headerSection.get<StringFieldModel>(headerSection.lastName).label,
            headerSection.get<StringFieldModel>(headerSection.address).label,
            headerSection.get<StringFieldModel>(headerSection.city).label,
            headerSection.get<OptionFieldModel>(headerSection.state).label,
            headerSection.get<StringFieldModel>(headerSection.zipCode).label,
            headerSection.get<StringFieldModel>(headerSection.dateOfBirth).label,
            headerSection.get<OptionFieldModel>(headerSection.injuryStatus).label,
            headerSection.get<OptionFieldModel>(headerSection.sex).label,
            headerSection.get<StringFieldModel>(headerSection.race).label,
            headerSection.get<StringFieldModel>(headerSection.seatingLocation).label,
            headerSection.get<OptionFieldModel>(headerSection.ejection).label,
            headerSection.get<OptionFieldModel>(headerSection.medicalFacilityTransport).label,
            headerSection.get<OptionFieldModel>(headerSection.airBagDeployment).label,
            headerSection.get<OptionFieldModel>(headerSection.safetyEquipment).label,
            headerSection.get<OptionFieldModel>(headerSection.restraintDevice).label,
            headerSection.get<OptionFieldModel>(headerSection.headInjury).label
        ]);
    });

    it("renders one header row plus one row per passenger", async () => {
        const { container } = await mount();

        // the name and address column nests two lines of its own in each, which are not rows
        expect(container.querySelectorAll(":scope > .f-form-stackpanel.flex-row")).toHaveLength(5);
    });

    /** A passenger's name and address are kept in parts, as a person's and a witness's are. */
    it("gives each row a box for every part of the passenger's name and address", async () => {
        const { sections } = await mount();
        const parts = (row: PassengersSectionModel) => [row.getFirstName(), row.getMiddleInitial(), row.getLastName(), row.getAddress(), row.getCity(), row.getState(), row.getZipCode()];

        expect(sections.flatMap(row => parts(row).map(field => document.getElementById(field.id!) !== null))).not.toContain(false);
    });

    it("renders none of the four data rows with their own label", async () => {
        const { container } = await mount();

        expect(container.querySelectorAll("label")).toHaveLength(0);
    });

    /** The form numbers every passenger, in their person's unit. */
    it("closes each row's Person # and Unit # to typing", async () => {
        const { sections } = await mount();

        expect(sections.map(row => inputFor(row.getPersonNumber().id).disabled)).toEqual([true, true, true, true]);
        expect(sections.map(row => inputFor(row.getUnitNumber().id).disabled)).toEqual([true, true, true, true]);
    });

    /** On the narrative page a row's unit can't be told from where it sits. */
    it("leaves each row's Unit # open when the officer types it, its Person # still closed", async () => {
        const { sections } = await mount(true);

        expect(sections.map(row => inputFor(row.getUnitNumber().id).disabled)).toEqual([false, false, false, false]);
        expect(sections.map(row => inputFor(row.getPersonNumber().id).disabled)).toEqual([true, true, true, true]);
    });
});
