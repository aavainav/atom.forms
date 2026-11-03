import { describe, expect, it } from "vitest";
import { ICitationPrefill, IReportReference, FindOption } from "@forms/core";

import { DemoCitationFormModel } from "../../src/models/demo-citation-form";
import { createForm } from "../fixtures/form";
import { createValueLists } from "../fixtures/service";

const source: IReportReference = { id: "crash-1", identity: { name: "Demo Crash Report", version: "2026-10" }, pageId: "person-1", reportNumber: "2600001" };

/** Dana, driving her Camry, as the demo crash hands her over: a state by another list's code, her sex by code alone. */
const prefill: ICitationPrefill = {
    incident: { city: "Columbia", county: { value: "40", description: "Richland" }, date: "10/14/2026", location: "Main St at Gervais St", time: "1532" },
    person: {
        address: "12 Elm St",
        city: "Columbia",
        dateOfBirth: "04/12/1988",
        firstName: "Dana",
        lastName: "Whitfield",
        licenseNumber: "D1234567",
        middleName: "Lee",
        sex: { value: "F", description: "" },
        state: { value: "45", description: "South Carolina" },
        zipCode: "29201"
    },
    source,
    vehicle: { make: { value: "11", description: "Toyota" }, model: { value: "3", description: "Camry" }, plate: "ABC123", plateState: { value: "SC", description: "South Carolina" }, vin: "4T1BF1FK5CU000001", year: 2019 }
};

/** Looks a coded answer up as the report viewer does: by its name, then by its code. */
const valueLists = createValueLists();
const findOption: FindOption = async (listId, option, parentValue) =>
    (option.description ? await valueLists.findByDescription(listId, option.description, parentValue) : undefined)
    ?? (option.value ? await valueLists.findByValueOrDescription(listId, option.value, parentValue) : undefined);

/** A new demo citation with the prefill applied. */
async function apply(given: ICitationPrefill = prefill, form?: DemoCitationFormModel): Promise<DemoCitationFormModel> {
    return (form ?? await createForm()).applyCitationPrefill(given, findOption);
}

describe("DemoCitationFormModel.applyCitationPrefill", () => {
    it("fills the violator from the person, as the crash wrote them", async () => {
        const violator = (await apply()).getCitationPages()[0].getViolatorSection();

        expect([violator.getFirstName(), violator.getLastName(), violator.getAddress(), violator.getCity(), violator.getZipCode()].map(field => field.getValue()))
            .toEqual(["DANA", "WHITFIELD", "12 ELM ST", "COLUMBIA", "29201"]);
        expect(violator.getDateOfBirth().getValue()).toBe("1988-04-12");
    });

    it("looks a coded answer up in the citation's lists by its name, and by its code when it has no name", async () => {
        const violator = (await apply()).getCitationPages()[0].getViolatorSection();

        expect(violator.getState().getValue()).toMatchObject({ value: "SC", description: "SOUTH CAROLINA" });
        expect(violator.getSex().getValue()).toMatchObject({ value: "F", description: "FEMALE" });
    });

    it("fills the vehicle, finding the model under its make", async () => {
        const vehicle = (await apply()).getCitationPages()[0].getVehicleSection();

        expect(vehicle.getMake().getValue()).toMatchObject({ value: "TOYT", description: "TOYOTA" });
        expect(vehicle.getModel().getValue()).toMatchObject({ value: "CAM", description: "CAMRY" });
        expect(vehicle.getPlateState().getValue()).toMatchObject({ value: "SC" });
        expect([vehicle.getPlate().getValue(), vehicle.getYear().getValue()]).toEqual(["ABC123", 2019]);
    });

    it("leaves a make the citation's list doesn't hold blank, and its model with it", async () => {
        const vehicle = (await apply({ ...prefill, vehicle: { ...prefill.vehicle, make: { value: "ZZ", description: "Not A Make" } } })).getCitationPages()[0].getVehicleSection();

        expect(vehicle.getMake().getIsEmpty()).toBe(true);
        expect(vehicle.getModel().getIsEmpty()).toBe(true);
    });

    it("fills a pedestrian's citation, with no vehicle", async () => {
        const page = (await apply({ ...prefill, vehicle: undefined })).getCitationPages()[0];

        expect(page.getViolatorSection().getLastName().getValue()).toBe("WHITFIELD");
        expect(page.getVehicleSection().getMake().getIsEmpty()).toBe(true);
        expect(page.getVehicleSection().getPlate().getIsEmpty()).toBe(true);
    });

    it("takes the crash's date, time and place for the first charge, the date kept closed as the stamp was", async () => {
        const charge = (await apply()).getCitationPages()[0].getChargeSection();

        expect([charge.getViolationDate().getValue(), charge.getViolationTime().getValue(), charge.getLocation().getValue()]).toEqual(["2026-10-14", "1532", "MAIN ST AT GERVAIS ST"]);
        expect(charge.getViolationDate().getIsEnabled()).toBe(false);
    });

    it("clears and opens a date it can't read, and clears a time it can't read, rather than keeping today's", async () => {
        const charge = (await apply({ ...prefill, incident: { ...prefill.incident, date: "Oct 14", time: "3:32 PM" } })).getCitationPages()[0].getChargeSection();

        expect(charge.getViolationDate().getValue()).toBe("");
        expect(charge.getViolationDate().getIsEnabled()).toBe(true);
        expect(charge.getViolationTime().getValue()).toBe("");
    });

    it("links the citation to the crash and person it was written from, and saves the link", async () => {
        const form = await apply();

        expect(form.source).toEqual(source);
        expect(form.extractData().source).toEqual(source);
    });

    it("writes the violator and vehicle onto every charge page", async () => {
        const blank = await createForm();
        const [, second] = (await apply(prefill, await blank.ensurePageCount(blank.citationPage, 2))).getCitationPages();

        expect(second.getViolatorSection().getLastName().getValue()).toBe("WHITFIELD");
        expect(second.getVehicleSection().getMake().getValue()).toMatchObject({ value: "TOYT" });
    });
});
