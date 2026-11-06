import { describe, expect, it } from "vitest";
import { IOptionValue } from "@forms/core";

import { ITR310Data } from "../../src/mapping/tr310-data";
import { TR310FormModel } from "../../src/models/tr310-form";
import "../fixtures/form";

const driver: IOptionValue = { value: "1", description: "MV DRIVER" };
const nonMotorist: IOptionValue = { value: "3", description: "NON-MOTORIST" };
const southCarolina: IOptionValue = { value: "SC", description: "SOUTH CAROLINA" };

/** A saved report: Dana drove unit 1, which Pat owns; Riley was on foot, unit 2. */
const data: ITR310Data = {
    baseIntersectionRouteName: "GERVAIS ST",
    collisionCityOrTown: "COLUMBIA",
    collisionCounty: { value: "40", description: "RICHLAND" },
    collisionDate: "2026-10-14",
    collisionTime: "1532",
    coordinatesLatitude: "34.0007123",
    coordinatesLongitude: "-81.0348145",
    headerCrashReportNumber: "2600001",
    routeName: "MAIN ST",
    persons: [
        {
            driverLicenseClass: "D",
            driverLicenseNumber: "D1234567",
            driverLicenseState: southCarolina,
            personAddress: "12 ELM ST",
            personCity: "COLUMBIA",
            personDateOfBirth: "04/12/1988",
            personFirstName: "DANA",
            personHeaderPersonId: "person-a",
            personHeaderPersonType: driver,
            personHeaderUnitId: "unit-1",
            personLastName: "WHITFIELD",
            personMiddleName: "LEE",
            personRace: "W",
            personSex: { value: "F", description: "FEMALE" },
            personState: southCarolina,
            personZipCode: "29201"
        },
        { personFirstName: "RILEY", personHeaderPersonId: "person-b", personHeaderPersonType: nonMotorist, personHeaderUnitId: "unit-2", personLastName: "OKAFOR" }
    ],
    units: [
        {
            ownerAddress: "40 OAK AVE",
            ownerCity: "CAYCE",
            ownerFirstName: "PAT",
            ownerLastName: "WHITFIELD",
            ownerState: southCarolina,
            ownerZipCode: "29033",
            unitHeaderUnitId: "unit-1",
            vehicleIdentificationNumber: "4T1BF1FK5CU000001",
            vehicleMake: { value: "TOYT", description: "TOYOTA" },
            vehicleModel: { value: "CAM", description: "CAMRY" },
            vehiclePlateNumber: "ABC123",
            vehicleState: southCarolina,
            vehicleYear: 2019,
            violationOneCharge: "FOLLOWING TOO CLOSELY",
            violationOneStatuteNumber: "56-5-1930",
            violationTwoCharge: "DUI",
            violationTwoStatuteNumber: "56-5-2930(A)"
        },
        // the second row only, so an empty first row is shown left out
        { unitHeaderUnitId: "unit-2", violationTwoCharge: "PEDESTRIAN IN ROADWAY", violationTwoStatuteNumber: "56-5-3150" }
    ]
};

/** The report as saved once: a record's id and revision, and the people above. */
async function savedReport(): Promise<TR310FormModel> {
    return new TR310FormModel({ id: "crash-1", revision: 1 }).initialize().then(form => form.populate({ data: { ...form.extractData(), ...data } }));
}

describe("TR310FormModel's citation prefill", () => {
    it("offers every person page, named by number and name", async () => {
        const form = await savedReport();
        const pages = form.getPersonPages();

        expect(form.getPrefillCandidates()).toEqual([
            { formPageId: pages[0].id, pageId: "person-a", title: "Person 1: DANA WHITFIELD" },
            { formPageId: pages[1].id, pageId: "person-b", title: "Person 2: RILEY OKAFOR" }
        ]);
    });

    it("carries the person and their licence, a code typed as text as a code", async () => {
        const prefill = (await savedReport()).getPrefill("person-a");

        expect(prefill?.person).toEqual({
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
        });
    });

    it("carries a driver's unit's vehicle and owner", async () => {
        const prefill = (await savedReport()).getPrefill("person-a");

        expect(prefill?.vehicle).toEqual({
            make: { value: "TOYT", description: "TOYOTA" },
            model: { value: "CAM", description: "CAMRY" },
            plate: "ABC123",
            plateState: southCarolina,
            vin: "4T1BF1FK5CU000001",
            year: 2019
        });
        expect(prefill?.owner).toEqual({ address: "40 OAK AVE", city: "CAYCE", firstName: "PAT", lastName: "WHITFIELD", middleName: "", state: southCarolina, zipCode: "29033" });
    });

    /** A pedestrian's unit is themselves, with no vehicle or owner. */
    it("carries no vehicle or owner for someone who wasn't driving", async () => {
        const prefill = (await savedReport()).getPrefill("person-b");

        expect(prefill?.person.firstName).toBe("RILEY");
        expect(prefill?.vehicle).toBeUndefined();
        expect(prefill?.owner).toBeUndefined();
    });

    it("carries the charges on a driver's unit, in the rows' order", async () => {
        expect((await savedReport()).getPrefill("person-a")?.violations).toEqual([
            { description: "FOLLOWING TOO CLOSELY", statute: "56-5-1930" },
            { description: "DUI", statute: "56-5-2930(A)" }
        ]);
    });

    /** A non-motorist's unit is themselves, so its charges are theirs; an empty row is left out. */
    it("carries the charges on a non-motorist's own unit, leaving out an empty row", async () => {
        expect((await savedReport()).getPrefill("person-b")?.violations).toEqual([{ description: "PEDESTRIAN IN ROADWAY", statute: "56-5-3150" }]);
    });

    it("carries no charges for a person whose unit has none written", async () => {
        const form = await new TR310FormModel({ id: "crash-1", revision: 1 }).initialize();
        const personId = form.getPersonPages()[0].getPersonHeaderSection().getPersonId().getValue();

        expect(form.getPrefill(personId)?.violations).toEqual([]);
    });

    it("carries the collision as the report wrote it, the road at its base intersection", async () => {
        const prefill = (await savedReport()).getPrefill("person-a");

        expect(prefill?.incident).toEqual({
            city: "COLUMBIA",
            county: { value: "40", description: "RICHLAND" },
            date: "2026-10-14",
            latitude: "34.0007123",
            location: "MAIN ST AT GERVAIS ST",
            longitude: "-81.0348145",
            time: "1532"
        });
    });

    it("names the report and the person it came from", async () => {
        const form = await savedReport();

        expect(form.getPrefill("person-a")?.source).toEqual({ identity: { name: form.name, version: form.version }, id: "crash-1", pageId: "person-a", reportNumber: "2600001" });
    });

    it("gives nothing for a person the report does not hold", async () => {
        expect((await savedReport()).getPrefill("person-z")).toBeUndefined();
    });
});
