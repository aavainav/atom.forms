import { describe, expect, it } from "vitest";
import { IReportPrefill, IReportReference, FindOption } from "@forms/core";

import { DemoWarningFormModel } from "../../src/models/demo-warning-form";
import { createForm } from "../fixtures/form";
import { createValueLists } from "../fixtures/service";

const source: IReportReference = { id: "crash-1", identity: { name: "Demo Crash Report", version: "2026-10" }, pageId: "person-1", reportNumber: "2600001" };

/** Dana, driving her Camry, as the demo crash hands her over: a state by another list's code, her sex by code alone. */
const prefill: IReportPrefill = {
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

/** A new demo warning with the prefill applied. */
async function apply(given: IReportPrefill = prefill): Promise<DemoWarningFormModel> {
    return (await createForm()).applyPrefill(given, findOption);
}

describe("DemoWarningFormModel.applyPrefill", () => {
    it("fills the person, as the crash wrote them", async () => {
        const person = (await apply()).getWarningPage().getPersonSection();

        expect([person.getFirstName(), person.getLastName(), person.getAddress(), person.getCity(), person.getZipCode()].map(field => field.getValue()))
            .toEqual(["DANA", "WHITFIELD", "12 ELM ST", "COLUMBIA", "29201"]);
        expect(person.getDateOfBirth().getValue()).toBe("1988-04-12");
    });

    it("looks a coded answer up in the warning's lists by its name, and by its code when it has no name", async () => {
        const person = (await apply()).getWarningPage().getPersonSection();

        expect(person.getState().getValue()).toMatchObject({ value: "SC", description: "SOUTH CAROLINA" });
        expect(person.getSex().getValue()).toMatchObject({ value: "F", description: "FEMALE" });
    });

    it("fills the vehicle, finding the model under its make", async () => {
        const vehicle = (await apply()).getWarningPage().getVehicleSection();

        expect(vehicle.getMake().getValue()).toMatchObject({ value: "TOYT", description: "TOYOTA" });
        expect(vehicle.getModel().getValue()).toMatchObject({ value: "CAM", description: "CAMRY" });
        expect(vehicle.getPlateState().getValue()).toMatchObject({ value: "SC" });
        expect([vehicle.getPlate().getValue(), vehicle.getYear().getValue()]).toEqual(["ABC123", 2019]);
    });

    it("leaves a make the warning's list doesn't hold blank, and its model with it", async () => {
        const vehicle = (await apply({ ...prefill, vehicle: { ...prefill.vehicle, make: { value: "ZZ", description: "Not A Make" } } })).getWarningPage().getVehicleSection();

        expect(vehicle.getMake().getIsEmpty()).toBe(true);
        expect(vehicle.getModel().getIsEmpty()).toBe(true);
    });

    it("fills a pedestrian's warning, with no vehicle", async () => {
        const page = (await apply({ ...prefill, vehicle: undefined })).getWarningPage();

        expect(page.getPersonSection().getLastName().getValue()).toBe("WHITFIELD");
        expect(page.getVehicleSection().getMake().getIsEmpty()).toBe(true);
        expect(page.getVehicleSection().getPlate().getIsEmpty()).toBe(true);
    });

    it("takes the crash's date, time and place for the stop, left open", async () => {
        const stop = (await apply()).getWarningPage().getStopSection();

        expect([stop.getDate().getValue(), stop.getTime().getValue(), stop.getLocation().getValue()]).toEqual(["2026-10-14", "1532", "MAIN ST AT GERVAIS ST"]);
        expect([stop.getDate().getIsEnabled(), stop.getTime().getIsEnabled()]).toEqual([true, true]);
    });

    it("leaves a date or time it can't read blank", async () => {
        const stop = (await apply({ ...prefill, incident: { ...prefill.incident, date: "Oct 14", time: "3:32 PM" } })).getWarningPage().getStopSection();

        expect([stop.getDate().getValue(), stop.getTime().getValue()]).toEqual(["", ""]);
    });

    it("links the warning to the crash and person it was written from, and saves the link", async () => {
        const form = await apply();

        expect(form.source).toEqual(source);
        expect(form.extractData().source).toEqual(source);
    });

    /** A crash says nothing of why a warning is given or who gives it. */
    it("leaves the reason and the officer to the officer", async () => {
        const page = (await apply()).getWarningPage();

        expect([page.getReasonSection().getSpeeding().getValue(), page.getReasonSection().getOther().getValue()]).toEqual([false, false]);
        expect(page.getOfficerSection().getOfficerName().getIsEmpty()).toBe(true);
    });
});
