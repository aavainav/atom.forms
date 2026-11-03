import { describe, expect, it } from "vitest";
import { ICitationPrefill, IOptionValue, IReportReference, FindOption } from "@forms/core";

import { FrontPageModel } from "../../src/models/front-page/front-page";
import { S438FormModel } from "../../src/models/s438-form";
import { TrialPageModel } from "../../src/models/trial-page/trial-page";
import { createForm, createTrialForm } from "../fixtures/form";
import { createValueLists } from "../fixtures/service";

const source: IReportReference = { id: "crash-1", identity: { name: "SC TR-310 - Traffic Collision Report", version: "1.0" }, pageId: "person-a", reportNumber: "2600001" };
const southCarolina: IOptionValue = { value: "SC", description: "SOUTH CAROLINA" };

/** Dana, driving Pat's Toyota, as the TR-310 hands her over: race and licence class as typed codes, the county by another list's code. */
const prefill: ICitationPrefill = {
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

/** A new court citation, or the citation given, with the prefill applied. */
async function apply(given: ICitationPrefill = prefill, form?: S438FormModel): Promise<S438FormModel> {
    return (form ?? await createForm()).applyCitationPrefill(given, findOption);
}

/** The court copy's date of violation box. */
function courtDate(form: S438FormModel) {
    return form.getFrontPageCollection().getFirstPage<FrontPageModel>().getViolationSection().getDateOfViolation();
}

describe("S438FormModel.applyCitationPrefill", () => {
    it("writes the person as the violator, codes looked up in the ticket's own lists", async () => {
        const data = (await apply()).extractData();

        expect(data).toMatchObject({
            violatorCity: "COLUMBIA",
            violatorDateOfBirth: "04/12/1988",
            violatorDriverLicenseClass: { value: "D" },
            violatorDriverLicenseNumber: "D1234567",
            violatorDriverLicenseState: southCarolina,
            violatorFirstName: "DANA",
            violatorLastName: "WHITFIELD",
            violatorMiddleName: "LEE",
            violatorRace: { value: "W", description: "WHITE" },
            violatorSex: { value: "F", description: "FEMALE" },
            violatorState: southCarolina,
            violatorStreetAddress: "12 ELM ST",
            violatorZipCode: "29201"
        });
    });

    it("writes the vehicle and an owner who is not the violator, the ZIP cut to five digits", async () => {
        const data = (await apply()).extractData();

        expect(data).toMatchObject({
            ownerCity: "CAYCE",
            ownerFirstName: "PAT",
            ownerLastName: "WHITFIELD",
            ownerState: southCarolina,
            ownerStreetAddress: "40 OAK AVE",
            ownerZipCode: "29033",
            vehicleLicenseNumber: "ABC123",
            vehicleLicenseState: southCarolina,
            vehicleMake: { value: "TOYT", description: "TOYOTA" },
            vehicleYear: 2019
        });
    });

    /** The owner boxes are for an owner who is not the violator. */
    it("leaves the owner off when they are the violator", async () => {
        const data = (await apply({ ...prefill, owner: { firstName: "Dana", lastName: "Whitfield ", address: "12 ELM ST" } })).extractData();

        expect(data.ownerFirstName).toBe("");
        expect(data.ownerStreetAddress).toBe("");
    });

    it("writes where and when, the date as the ticket writes one and the coordinates to five decimals", async () => {
        const data = (await apply()).extractData();

        expect(data).toMatchObject({
            violationDateOfViolation: "10/14/2026",
            violationLocation: "MAIN ST AT GERVAIS ST",
            violationLocationCity: "COLUMBIA",
            violationLocationCounty: { value: "40", description: "RICHLAND" },
            violationLocationLatitude: "34.00071",
            violationLocationLongitude: "-81.03481",
            violationTimeOfViolation: "1532"
        });
    });

    it("keeps the crash's date closed, as the stamp was", async () => {
        expect(courtDate(await apply()).isEnabled).toBe(false);
    });

    it("clears and opens a date it can't read, and clears a time it can't read", async () => {
        const form = await apply({ ...prefill, incident: { ...prefill.incident, date: "14 October", time: "3:32 PM" } });

        expect(courtDate(form).getValue()).toBe("");
        expect(courtDate(form).isEnabled).toBe(true);
        expect(form.extractData().violationTimeOfViolation).toBe("");
    });

    it("leaves a code its lists don't hold blank", async () => {
        const data = (await apply({ ...prefill, person: { ...prefill.person, race: { value: "Q", description: "" } } })).extractData();

        expect(data.violatorRace).toEqual({ value: "", description: "" });
    });

    it("writes onto the trial copy of a trial citation", async () => {
        const form = await apply(prefill, await createTrialForm());
        const data = form.extractData();

        expect(data).toMatchObject({ trialViolatorFirstName: "DANA", trialVehicleMake: { value: "TOYT" }, trialViolationDateOfViolation: "10/14/2026", trialOwnerFirstName: "PAT" });
        expect(form.getTrialPageCollection().getFirstPage<TrialPageModel>().getViolationSection().getDateOfViolation().isEnabled).toBe(false);
    });

    it("links back to the crash and person it came from", async () => {
        expect((await apply()).source).toEqual(source);
    });
});
