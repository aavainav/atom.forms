import { describe, expect, it } from "vitest";
import { IOptionValue, IReportPrefill, IReportPrefillViolation, IReportReference, FindOption, FindViolation } from "@forms/core";
import { ViolationService } from "@forms/feature-violations";

import { FrontPageModel } from "../../src/models/front-page/front-page";
import { S438FormModel } from "../../src/models/s438-form";
import { TrialPageModel } from "../../src/models/trial-page/trial-page";
import { s438ViolationLists } from "../../src/violations";
import { createForm, createTrialForm } from "../fixtures/form";
import { createValueLists } from "../fixtures/service";

const source: IReportReference = { id: "crash-1", identity: { name: "SC TR-310 - Traffic Collision Report", version: "1.0" }, pageId: "person-a", reportNumber: "2600001" };
const southCarolina: IOptionValue = { value: "SC", description: "SOUTH CAROLINA" };

/** Dana, driving Pat's Toyota, as the TR-310 hands her over: race and licence class as typed codes, the county by another list's code. */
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

/** Looks a coded answer up as the report editor does: by its name, then by its code. */
const valueLists = createValueLists();
const findOption: FindOption = async (listId, option, parentValue) =>
    (option.description ? await valueLists.findByDescription(listId, option.description, parentValue) : undefined)
    ?? (option.value ? await valueLists.findByValueOrDescription(listId, option.value, parentValue) : undefined);

/** Looks a charge up as the report editor does: in the ticket's own violation list, answering with the list's entry. */
const violations = new ViolationService();
s438ViolationLists.forEach(definition => violations.registerList(definition));
const findViolation: FindViolation = async (listId, violation) => {
    const found = violation.statute ? await violations.findMatch(listId, violation.statute, violation.description) : undefined;
    return found && { description: found.description, fine: found.fine, points: found.points, requiresCourtAppearance: found.requiresCourtAppearance, statute: found.statute ?? found.code };
};

/** Charges as the TR-310 hands them over: the statute as the officer typed it, unpadded, and the charge in their own words. */
const following: IReportPrefillViolation = { description: "Following too closely", statute: "56-5-1930" };
/** A statute the list files several offenses under, told apart only by the charge as the list words it. */
const dui = (description: string): IReportPrefillViolation => ({ description, statute: "56-5-2930(A)" });

/** A new court citation, or the citation given, with the prefill applied. */
async function apply(given: IReportPrefill = prefill, form?: S438FormModel): Promise<S438FormModel> {
    return (form ?? await createForm()).applyPrefill(given, findOption, findViolation);
}

/** The court copy's date of violation box. */
function courtDate(form: S438FormModel) {
    return form.getFrontPageCollection().getFirstPage<FrontPageModel>().getViolationSection().getDateOfViolation();
}

describe("S438FormModel.applyPrefill", () => {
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
        expect(courtDate(await apply()).getIsEnabled()).toBe(false);
    });

    it("clears and opens a date it can't read, and clears a time it can't read", async () => {
        const form = await apply({ ...prefill, incident: { ...prefill.incident, date: "14 October", time: "3:32 PM" } });

        expect(courtDate(form).getValue()).toBe("");
        expect(courtDate(form).getIsEnabled()).toBe(true);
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
        expect(form.getTrialPageCollection().getFirstPage<TrialPageModel>().getViolationSection().getDateOfViolation().getIsEnabled()).toBe(false);
    });

    it("links back to the crash and person it came from", async () => {
        expect((await apply()).source).toEqual(source);
    });

    describe("the crash's charges", () => {
        /** As a charge picked from the list is: the list's own section number, description, points and court appearance, none hand-editable. */
        it("writes a charge the ticket's list holds as the list words it, locked", async () => {
            const form = await apply({ ...prefill, violations: [following] });
            const charge = form.getFrontPageCollection().getFirstPage<FrontPageModel>().getViolationSection();
            const boxes = [charge.getSectionNumber(), charge.getDescription(), charge.getScPoints(), charge.getCourtAppearanceRequiredYes(), charge.getCourtAppearanceRequiredNo()];

            expect(form.extractData()).toMatchObject({
                violationCourtAppearanceRequiredNo: false,
                violationCourtAppearanceRequiredYes: false,
                violationDescription: "FOLLOWING VEHICLE TOO CLOSELY",
                violationScPoints: 4,
                violationSectionNumber: "56-05-1930"
            });
            expect(boxes.map(box => box.getIsEnabled())).toEqual([false, false, false, false, false]);
        });

        /** Guessing among a statute's offenses could put the wrong one on the ticket, so the officer picks it. */
        it("fills a statute the list files several offenses under only when the charge is worded as one of them", async () => {
            const worded = (await apply({ ...prefill, violations: [dui("Driving under the influence; .16 or more; 2nd offense")] })).extractData();
            const unworded = (await apply({ ...prefill, violations: [dui("DUI 2nd")] })).extractData();

            expect(worded.violationDescription).toBe("DRIVING UNDER THE INFLUENCE; .16 OR MORE; 2ND OFFENSE");
            expect([unworded.violationSectionNumber, unworded.violationDescription]).toEqual(["", ""]);
        });

        /** Each charge on an S438 carries its own date and time. */
        it("gives each further charge a front page of its own, with the crash's date and time", async () => {
            const pages = (await apply({ ...prefill, violations: [following, dui("Driving under the influence; .16 or more; 2nd offense")] })).getFrontPageCollection().getPages<FrontPageModel>();
            const second = pages[1].getViolationSection();

            expect(pages).toHaveLength(2);
            expect([second.getSectionNumber(), second.getDateOfViolation(), second.getTimeOfViolation()].map(box => box.getValue())).toEqual(["56-05-2930(A)", "10/14/2026", "1532"]);
            expect(second.getSectionNumber().getIsEnabled()).toBe(false);
        });

        it("skips a charge the ticket's list doesn't hold, adding no page for it", async () => {
            const form = await apply({ ...prefill, violations: [{ description: "RECKLESS", statute: "99-99-9999" }, following] });

            expect(form.getFrontPageCollection().pages).toHaveLength(1);
            expect(form.extractData().violationSectionNumber).toBe("56-05-1930");
        });

        it("leaves the charge open for the officer when the crash wrote none", async () => {
            const charge = (await apply()).getFrontPageCollection().getFirstPage<FrontPageModel>().getViolationSection();

            expect([charge.getSectionNumber().getIsEmpty(), charge.getSectionNumber().getIsEnabled()]).toEqual([true, true]);
        });

        it("writes the charges onto the trial copy of a trial citation", async () => {
            const form = await apply({ ...prefill, violations: [following] }, await createTrialForm());

            expect(form.extractData()).toMatchObject({ trialViolationDescription: "FOLLOWING VEHICLE TOO CLOSELY", trialViolationScPoints: 4, trialViolationSectionNumber: "56-05-1930" });
            expect(form.getTrialPageCollection().getFirstPage<TrialPageModel>().getViolationSection().getSectionNumber().getIsEnabled()).toBe(false);
        });
    });
});
