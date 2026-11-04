import { beforeEach, describe, expect, it } from "vitest";

import { IS438Data, IS438TrialViolationData, IS438ViolationData, S438CitationType } from "../../src/mapping/s438-data";
import { S438Mapper } from "../../src/mapping/s438-mapper";
import { FrontPageModel } from "../../src/models/front-page/front-page";
import { S438FormModel } from "../../src/models/s438-form";
import { createForm, createTrialForm } from "../fixtures/form";

/** A value for every field, text in capitals as the boxes keep it (the trial notes, free text, as written); `Required<...>` makes a forgotten one fail `yarn test-types`. */
const violation: Required<IS438ViolationData> = {
    violationBloodAlcoholLevel: "0.02",
    violationCourtAppearanceRequiredNo: true,
    violationCourtAppearanceRequiredYes: true,
    violationDateOfViolation: "02/14/2026",
    violationDescription: "FAILURE TO YIELD",
    violationScPoints: 4,
    violationSectionNumber: "56-5-2930",
    violationSpeed: 45,
    violationSpeedLimit: 35,
    violationTicketNumber: "20260000001235",
    violationTimeOfViolation: "14:05"
};

const trialViolation: Required<IS438TrialViolationData> = {
    trialViolationBloodAlcoholLevel: "0.04",
    trialViolationCourtAppearanceRequiredNo: true,
    trialViolationCourtAppearanceRequiredYes: true,
    trialViolationDateOfViolation: "02/15/2026",
    trialViolationDescription: "IMPROPER LANE CHANGE",
    trialViolationScPoints: 2,
    trialViolationSectionNumber: "56-5-1900",
    trialViolationSpeed: 50,
    trialViolationSpeedLimit: 45,
    trialViolationTicketNumber: "20260000005679",
    trialViolationTimeOfViolation: "15:10"
};

const data: Required<IS438Data> = {
    additionalTrialViolations: [trialViolation],
    additionalViolations: [violation],
    arrestingOfficerBailDeposited: "150.00",
    arrestingOfficerBondAmountRequested: "500.00",
    arrestingOfficerDateOfArrest: "01/31/2026",
    arrestingOfficerName: "R. ELLIS",
    arrestingOfficerRank: "SERGEANT",
    arrestingOfficerSccjaOfficerNumber: "SC-99812",
    courtCity: "COLUMBIA",
    courtDateOfTrial: "03/02/2026",
    courtName: "RICHLAND COUNTY MAGISTRATE",
    courtState: { value: "SC", description: "SOUTH CAROLINA" },
    courtStreetAddress: "1701 MAIN STREET",
    courtTimeOfTrial: "09:00",
    courtZipCode: "29201",
    ownerCity: "CHARLESTON",
    ownerFirstName: "MARION",
    ownerLastName: "WHITFIELD",
    ownerMiddleName: "T",
    ownerState: { value: "SC", description: "SOUTH CAROLINA" },
    ownerStreetAddress: "88 BROAD STREET",
    ownerZipCode: "29401",
    trialArrestingOfficerBailDeposited: "175.00",
    trialArrestingOfficerBailReceivedBy: "CLERK ADAMS",
    trialArrestingOfficerBondAmountRequested: "525.00",
    trialArrestingOfficerDateBailReceived: "02/02/2026",
    trialArrestingOfficerDateOfArrest: "02/01/2026",
    trialArrestingOfficerName: "T. RAMOS",
    trialArrestingOfficerRank: "CORPORAL",
    trialArrestingOfficerSccjaOfficerNumber: "SC-44120",
    trialCourtCity: "LEXINGTON",
    trialCourtDateOfTrial: "03/09/2026",
    trialCourtInformationAmountCollected: "150.00",
    trialCourtInformationAmountSuspended: "50.00",
    trialCourtInformationArrestResultOfCollision: true,
    trialCourtInformationCaseBeforeCircuitCourt: true,
    trialCourtInformationCaseBeforeFamilyCourt: true,
    trialCourtInformationCaseBeforeFederalCourt: true,
    trialCourtInformationCaseBeforeMagistrate: true,
    trialCourtInformationCaseBeforeMunicipalCourt: true,
    trialCourtInformationCertifiedCorrect: "J. MOORE",
    trialCourtInformationCertifiedDate: "03/10/2026",
    trialCourtInformationChargeConvictedOf: "SPEEDING 10 OVER",
    trialCourtInformationCommittedTo: "LEXINGTON COUNTY DETENTION",
    trialCourtInformationCourtIfDifferent: "LEXINGTON COUNTY MAGISTRATE",
    trialCourtInformationDefendantAppeared: true,
    trialCourtInformationDefendantDidNotAppear: true,
    trialCourtInformationDeterminedBac: true,
    trialCourtInformationDispositionDate: "03/09/2026",
    trialCourtInformationFine: "200.00",
    trialCourtInformationForfeitedBond: true,
    trialCourtInformationGuilty: true,
    trialCourtInformationJail: "5 DAYS",
    trialCourtInformationNolleProssed: true,
    trialCourtInformationNotGuilty: true,
    trialCourtInformationPledNoloContendere: true,
    trialCourtInformationSameAsOriginal: true,
    trialCourtInformationScPoints: 3,
    trialCourtInformationSuspend: "3 DAYS",
    trialCourtInformationTrialByJudge: true,
    trialCourtInformationTrialByJury: true,
    trialCourtInformationVehicleSearched: true,
    trialCourtName: "LEXINGTON COUNTY MAGISTRATE",
    trialCourtState: { value: "SC", description: "SOUTH CAROLINA" },
    trialCourtStreetAddress: "139 E MAIN STREET",
    trialCourtTimeOfTrial: "10:30",
    trialCourtZipCode: "29072",
    trialHeaderNotes: "Continued once at the defendant's request",
    trialHeaderVoid: true,
    trialOwnerCity: "GREENVILLE",
    trialOwnerFirstName: "LESLIE",
    trialOwnerLastName: "ORTEGA",
    trialOwnerMiddleName: "K",
    trialOwnerState: { value: "SC", description: "SOUTH CAROLINA" },
    trialOwnerStreetAddress: "12 PINE STREET",
    trialOwnerZipCode: "29601",
    trialVehicleAuto: true,
    trialVehicleBicycle: true,
    trialVehicleCombination: true,
    trialVehicleCommercialVehicle: true,
    trialVehicleHazardousMaterials: true,
    trialVehicleLicenseNumber: "CAR-9921",
    trialVehicleLicenseState: { value: "NC", description: "NORTH CAROLINA" },
    trialVehicleMake: { value: "TOYT", description: "TOYOTA" },
    trialVehicleMoped: true,
    trialVehicleMotorcycle: true,
    trialVehicleOther: true,
    trialVehiclePedestrian: true,
    trialVehicleYear: 2021,
    trialViolationBloodAlcoholLevel: "0.01",
    trialViolationCourtAppearanceRequiredNo: true,
    trialViolationCourtAppearanceRequiredYes: true,
    trialViolationDateOfViolation: "02/01/2026",
    trialViolationDescription: "SPEEDING 10 OVER",
    trialViolationLocation: "US-1 NORTHBOUND NEAR GIBSON ROAD",
    trialViolationLocationCity: "LEXINGTON",
    trialViolationLocationCounty: { value: "32", description: "LEXINGTON" },
    trialViolationLocationLatitude: "33.9815",
    trialViolationLocationLongitude: "-81.2362",
    trialViolationScPoints: 3,
    trialViolationSectionNumber: "56-5-1520",
    trialViolationSpeed: 65,
    trialViolationSpeedLimit: 55,
    trialViolationTicketNumber: "20260000005678",
    trialViolationTimeOfViolation: "08:15",
    trialViolatorCity: "LEXINGTON",
    trialViolatorCommercialDriverLicenseNo: true,
    trialViolatorCommercialDriverLicenseYes: true,
    trialViolatorDateOfBirth: "11/23/1990",
    trialViolatorDriverLicenseClass: { value: "D", description: "VEHICLES NOT EXCEEDING 26,000 LBS. GVW, EXCEPT MOTORCYCLES" },
    trialViolatorDriverLicenseNumber: "SC7654321",
    trialViolatorDriverLicenseState: { value: "SC", description: "SOUTH CAROLINA" },
    trialViolatorEyeColor: { value: "BLU", description: "BLUE" },
    trialViolatorFirstName: "CASEY",
    trialViolatorHairColor: { value: "BRO", description: "BROWN" },
    trialViolatorHeight: "6-01",
    trialViolatorLastName: "ORTEGA",
    trialViolatorMiddleName: "J",
    trialViolatorRace: { value: "H", description: "HISPANIC" },
    trialViolatorSex: { value: "M", description: "MALE" },
    trialViolatorState: { value: "SC", description: "SOUTH CAROLINA" },
    trialViolatorStreetAddress: "300 PARK ROAD",
    trialViolatorWeight: 180,
    trialViolatorZipCode: "29072",
    variant: "court",
    vehicleAuto: true,
    vehicleBicycle: true,
    vehicleCombination: true,
    vehicleCommercialVehicle: true,
    vehicleHazardousMaterials: true,
    vehicleLicenseNumber: "TRK-4417",
    vehicleLicenseState: { value: "SC", description: "SOUTH CAROLINA" },
    vehicleMake: { value: "FORD", description: "FORD" },
    vehicleMoped: true,
    vehicleMotorcycle: true,
    vehicleOther: true,
    vehiclePedestrian: true,
    vehicleYear: 2019,
    violationBloodAlcoholLevel: "0.00",
    violationCourtAppearanceRequiredNo: true,
    violationCourtAppearanceRequiredYes: true,
    violationDateOfViolation: "01/31/2026",
    violationDescription: "SPEEDING 15 OVER",
    violationLocation: "I-26 WESTBOUND NEAR MILE 108",
    violationLocationCity: "COLUMBIA",
    violationLocationCounty: { value: "40", description: "RICHLAND" },
    violationLocationLatitude: "34.0007",
    violationLocationLongitude: "-81.0348",
    violationScPoints: 2,
    violationSectionNumber: "56-5-1520",
    violationSpeed: 70,
    violationSpeedLimit: 55,
    violationTicketNumber: "20260000001234",
    violationTimeOfViolation: "13:42",
    violatorCity: "COLUMBIA",
    violatorCommercialDriverLicenseNo: true,
    violatorCommercialDriverLicenseYes: true,
    violatorDateOfBirth: "07/04/1988",
    violatorDriverLicenseClass: { value: "D", description: "VEHICLES NOT EXCEEDING 26,000 LBS. GVW, EXCEPT MOTORCYCLES" },
    violatorDriverLicenseNumber: "SC1234567",
    violatorDriverLicenseState: { value: "SC", description: "SOUTH CAROLINA" },
    violatorEyeColor: { value: "BRO", description: "BROWN" },
    violatorFirstName: "DANA",
    violatorHairColor: { value: "BLK", description: "BLACK" },
    violatorHeight: "5-09",
    violatorLastName: "WHITFIELD",
    violatorMiddleName: "R",
    violatorRace: { value: "W", description: "WHITE" },
    violatorSex: { value: "F", description: "FEMALE" },
    violatorState: { value: "SC", description: "SOUTH CAROLINA" },
    violatorStreetAddress: "1420 GERVAIS STREET",
    violatorWeight: 145,
    violatorZipCode: "29201"
};

/** Whether a key of the contract belongs to the trial pages rather than the front pages. */
function isTrialKey(key: string): boolean {
    return key.startsWith("trial") || key === "additionalTrialViolations";
}

/** The part of the full contract one copy carries, since a citation is written on the front pages or the trial pages and never both. */
function forCopy(citationType: S438CitationType): IS438Data {
    const fields = Object.entries(data).filter(([key]) => key !== "variant" && isTrialKey(key) === (citationType === "trial"));

    return { ...Object.fromEntries(fields), variant: citationType };
}

const courtData = forCopy("court");
const trialData = forCopy("trial");

describe("S438Mapper", () => {
    const mapper = new S438Mapper();
    let form: S438FormModel;

    beforeEach(async () => {
        form = await createForm();
    });

    describe("a round trip", () => {
        /** Everything answered has to survive a write and read back. */
        it("returns every field it was given, on a court citation", async () => {
            expect(mapper.extract(await mapper.populate(form, { data: courtData }))).toEqual(courtData);
        });

        it("returns every field it was given, on a trial citation", async () => {
            expect(mapper.extract(await mapper.populate(form, { data: trialData }))).toEqual(trialData);
        });

        it("survives a second trip unchanged", async () => {
            for (const record of [courtData, trialData]) {
                const once = mapper.extract(await mapper.populate(form, { data: record }));
                const twice = mapper.extract(await mapper.populate(await createForm(), { data: once }));

                expect(twice).toEqual(once);
            }
        });
    });

    describe("extract", () => {
        it("includes every field a court citation publishes, whether answered or not, and none of the trial copy's", () => {
            const extracted = mapper.extract(form);

            expect(Object.keys(extracted).sort()).toEqual(Object.keys(courtData).filter(key => key !== "additionalViolations").sort());
        });

        it("includes every field a trial citation publishes, whether answered or not, and none of the front page's", async () => {
            const extracted = mapper.extract(await createTrialForm());

            expect(Object.keys(extracted).sort()).toEqual(Object.keys(trialData).filter(key => key !== "additionalTrialViolations").sort());
        });

        it("says which copy the citation is on", async () => {
            expect(mapper.extract(form).variant).toBe("court");
            expect(mapper.extract(await createTrialForm()).variant).toBe("trial");
        });

        it("reports an untouched field at its type's default", () => {
            const extracted = mapper.extract(form);

            expect(extracted.violatorFirstName).toBe("");
            expect(extracted.vehicleYear).toBeNull();
        });

        /** A form the officer has not touched still carries the date and time of violation it stamped on itself. */
        it("stamps the date and time of violation a new form carries on itself", () => {
            const extracted = mapper.extract(form);

            expect(extracted.violationDateOfViolation).toBeTruthy();
            expect(extracted.violationTimeOfViolation).toBeTruthy();
        });

        /** The ticket number is the host's to deal, so a new form has none of its own. */
        it("stamps no ticket number on a new form", () => {
            expect(mapper.extract(form).violationTicketNumber).toBe("");
        });

        /** An unanswered number field holds null, and extract reports that rather than omitting the key. */
        it("reports an unanswered number as null rather than omitting it", async () => {
            const populated = await mapper.populate(form, { data: { violatorFirstName: "Dana" } });

            expect(mapper.extract(populated).vehicleYear).toBeNull();
            expect(mapper.extract(populated).violatorWeight).toBeNull();
        });

        it("reports no additional violations for a single-page citation", () => {
            expect("additionalViolations" in mapper.extract(form)).toBe(false);
        });
    });

    describe("populate", () => {
        it("leaves a field the data does not mention at the value it already held", async () => {
            const stamped = mapper.extract(form).violationDateOfViolation;
            expect(stamped).toBeTruthy();

            const populated = await mapper.populate(form, { data: { violatorFirstName: "Dana" } });

            expect(mapper.extract(populated).violationDateOfViolation).toBe(stamped);
        });

        it("creates a page per further violation", async () => {
            const populated = await mapper.populate(form, { data: { additionalViolations: [violation, violation] } });

            expect(populated.getFrontPageCollection().pages).toHaveLength(3);
        });

        /** Shared sections go onto every created page, since it skips the controller's copy. */
        it("writes the shared sections onto every page it creates", async () => {
            const populated = await mapper.populate(form, {
                data: {
                    violatorFirstName: "Dana",
                    additionalViolations: [violation]
                }
            });

            const names = populated
                .getFrontPageCollection()
                .getPages<FrontPageModel>()
                .map(page => page.getViolatorSection().getFirstName().getValue());

            expect(names).toEqual(["DANA", "DANA"]);
        });

        it("reshapes the form as the copy the record names", async () => {
            const populated = await mapper.populate(form, { data: { variant: "trial", trialViolatorFirstName: "Dana" } });

            expect(populated.getCitationType()).toBe("trial");
            expect(populated.getFrontPageCollection().pages).toHaveLength(0);
            expect(mapper.extract(populated).trialViolatorFirstName).toBe("DANA");
        });

        /** A host template names no copy, so the blank form the officer picked decides it. */
        it("keeps the copy the form was started as when the record names none", async () => {
            const populated = await mapper.populate(await createTrialForm(), { data: { trialViolatorFirstName: "Dana" } });

            expect(populated.getCitationType()).toBe("trial");
            expect(mapper.extract(populated).trialViolatorFirstName).toBe("DANA");
        });

        it("ignores the other copy's fields", async () => {
            const extracted = mapper.extract(await mapper.populate(form, { data: { trialViolatorFirstName: "Dana", violatorFirstName: "Casey" } }));

            expect(extracted.violatorFirstName).toBe("CASEY");
            expect(extracted).not.toHaveProperty("trialViolatorFirstName");
        });

        it("creates a trial page per further trial violation, sharing the rest across them", async () => {
            const populated = await mapper.populate(form, { data: { variant: "trial", trialViolatorFirstName: "Dana", trialViolationDescription: "Speeding", additionalTrialViolations: [trialViolation] } });
            const extracted = mapper.extract(populated);

            expect(populated.getTrialPageCollection().pages).toHaveLength(2);
            expect(extracted.trialViolationDescription).toBe("SPEEDING");
            expect(extracted.additionalTrialViolations?.[0].trialViolationDescription).toBe("IMPROPER LANE CHANGE");
        });

        it("keeps the first violation in the flat fields and the rest in the array", async () => {
            const extracted = mapper.extract(await mapper.populate(form, {
                data: {
                    violationDescription: "Speeding 15 over",
                    additionalViolations: [violation]
                }
            }));

            expect(extracted.violationDescription).toBe("SPEEDING 15 OVER");
            expect(extracted.additionalViolations?.[0].violationDescription).toBe("FAILURE TO YIELD");
        });

        /** Each violation is a ticket of its own, so its number is not shared with the others. */
        it("keeps each violation's own ticket number", async () => {
            const court = mapper.extract(await mapper.populate(form, { data: { violationTicketNumber: "T1", additionalViolations: [{ violationTicketNumber: "T2" }] } }));
            const trial = mapper.extract(await mapper.populate(form, { data: { variant: "trial", trialViolationTicketNumber: "T3", additionalTrialViolations: [{ trialViolationTicketNumber: "T4" }] } }));

            expect([court.violationTicketNumber, court.additionalViolations?.[0].violationTicketNumber]).toEqual(["T1", "T2"]);
            expect([trial.trialViolationTicketNumber, trial.additionalTrialViolations?.[0].trialViolationTicketNumber]).toEqual(["T3", "T4"]);
        });

        /** A record naming fewer violations than the form holds must not silently discard a page. */
        it("leaves a page beyond the end of the data in place", async () => {
            const threePages = await mapper.populate(form, { data: { additionalViolations: [violation, violation] } });

            const populated = await mapper.populate(threePages, { data: { additionalViolations: [violation] } });

            expect(populated.getFrontPageCollection().pages).toHaveLength(3);
        });

        it("returns a new form rather than changing the one it was given", async () => {
            const populated = await mapper.populate(form, { data: { violatorFirstName: "Dana" } });

            expect(populated).not.toBe(form);
            expect(mapper.extract(form).violatorFirstName).toBe("");
        });
    });
});
