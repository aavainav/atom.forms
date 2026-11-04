import { describe, expect, it } from "vitest";
import { IOptionValue, IReportPrefill, IReportReference, FindOption } from "@forms/core";

import { PublicContactOrWarningFormModel } from "../../src/models/public-contact-or-warning-form";
import { createForm } from "../fixtures/form";
import { createValueLists } from "../fixtures/service";

const source: IReportReference = { id: "crash-1", identity: { name: "SC TR-310 - Traffic Collision Report", version: "1.0" }, pageId: "person-a", reportNumber: "2600001" };
const southCarolina: IOptionValue = { value: "SC", description: "SOUTH CAROLINA" };

/** Dana, driving Pat's Toyota, as the TR-310 hands her over: race as a typed code, the county by another list's code. */
const prefill: IReportPrefill = {
    incident: { city: "COLUMBIA", county: { value: "79", description: "Richland" }, date: "2026-10-14", latitude: "34.0007123", location: "MAIN ST AT GERVAIS ST", longitude: "-81.0348145", time: "1532" },
    owner: { address: "40 OAK AVE", city: "CAYCE", firstName: "PAT", lastName: "WHITFIELD", state: southCarolina, zipCode: "29033-1234" },
    person: {
        address: "12 ELM ST",
        city: "COLUMBIA",
        dateOfBirth: "04/12/1988",
        firstName: "DANA",
        lastName: "WHITFIELD",
        licenseClass: { value: "D", description: "" },
        licenseNumber: "D1234567",
        licenseState: southCarolina,
        middleName: "LEE",
        race: { value: "W", description: "" },
        sex: { value: "F", description: "FEMALE" },
        state: southCarolina,
        zipCode: "29201"
    },
    source,
    vehicle: { make: { value: "TOYT", description: "TOYOTA" }, model: { value: "CAM", description: "CAMRY" }, plate: "ABC123", plateState: southCarolina, vin: "4T1BF1FK5CU000001", year: 2019 }
};

/** Looks a coded answer up as the report viewer does: by its name, then by its code. */
const valueLists = createValueLists();
const findOption: FindOption = async (listId, option, parentValue) =>
    (option.description ? await valueLists.findByDescription(listId, option.description, parentValue) : undefined)
    ?? (option.value ? await valueLists.findByValueOrDescription(listId, option.value, parentValue) : undefined);

/** A new warning with the prefill applied. */
async function apply(given: IReportPrefill = prefill): Promise<PublicContactOrWarningFormModel> {
    return (await createForm()).applyPrefill(given, findOption);
}

describe("PublicContactOrWarningFormModel.applyPrefill", () => {
    it("writes the person, codes looked up in the warning's own lists", async () => {
        const data = (await apply()).extractData();

        expect(data).toMatchObject({
            personDateOfBirth: "04/12/1988",
            personFirstName: "DANA",
            personGender: { value: "F", description: "FEMALE" },
            personLastName: "WHITFIELD",
            personMiddleInitial: "L",
            personRace: { value: "W", description: "WHITE" }
        });
    });

    it("writes the licence", async () => {
        expect((await apply()).extractData()).toMatchObject({ personDriverLicenseNumber: "D1234567", personLicensedState: southCarolina });
    });

    it("writes the vehicle, finding the model under its make", async () => {
        const data = (await apply()).extractData();

        expect(data).toMatchObject({
            vehicleLicenseNumber: "ABC123",
            vehicleMake: { value: "TOYT", description: "TOYOTA" },
            vehicleModel: { value: "CAM", description: "CAMRY" },
            vehicleState: southCarolina,
            vehicleYear: 2019
        });
    });

    it("writes where and when, the date as the warning writes one and the coordinates to five decimals", async () => {
        const data = (await apply()).extractData();

        expect(data).toMatchObject({
            personLatitude: "34.00071",
            personLongitude: "-81.03481",
            stopCounty: { value: "40", description: "RICHLAND" },
            stopDate: "10/14/2026",
            stopTime: "1532"
        });
    });

    it("leaves a date or time it can't read blank", async () => {
        const data = (await apply({ ...prefill, incident: { ...prefill.incident, date: "14 October", time: "3:32 PM" } })).extractData();

        expect([data.stopDate, data.stopTime]).toEqual(["", ""]);
    });

    it("leaves a code its lists don't hold blank", async () => {
        const data = (await apply({ ...prefill, person: { ...prefill.person, race: { value: "Q", description: "" } } })).extractData();

        expect(data.personRace).toEqual({ value: "", description: "" });
    });

    it("fills a pedestrian's warning, with no vehicle", async () => {
        const data = (await apply({ ...prefill, vehicle: undefined })).extractData();

        expect(data.personLastName).toBe("WHITFIELD");
        expect([data.vehicleLicenseNumber, data.vehicleMake, data.vehicleYear]).toEqual(["", { value: "", description: "" }, null]);
    });

    /** The prefill names no route on its own, and a crash says nothing of why a warning is given or who gives it. */
    it("leaves the route, the reasons, the agency and the officer to the officer", async () => {
        const data = (await apply()).extractData();

        expect([data.routeType, data.routeNumberOrName, data.agencyName, data.officerIssuedBy]).toEqual(["", "", "", ""]);
        expect([data.natureSpeeding, data.primaryReasonTrafficCollision]).toEqual([false, false]);
    });

    it("links back to the crash and person it came from, and saves the link", async () => {
        const form = await apply();

        expect(form.source).toEqual(source);
        expect(form.extractData().source).toEqual(source);
    });
});
