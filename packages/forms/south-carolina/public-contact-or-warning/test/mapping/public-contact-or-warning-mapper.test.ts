import { beforeEach, describe, expect, it } from "vitest";

import { IPublicContactOrWarningData } from "../../src/mapping/public-contact-or-warning-data";
import { PublicContactOrWarningFormModel } from "../../src/models/public-contact-or-warning-form";
import { PublicContactOrWarningMapper } from "../../src/mapping/public-contact-or-warning-mapper";
import { RecordPageModel } from "../../src/models/record-page/record-page";
import { createForm } from "../fixtures/form";

/** A value for every field, text in capitals as the boxes keep it; `Required<...>` makes a forgotten one fail `yarn test-types`. */
const data: Required<IPublicContactOrWarningData> = {
    agencyCity: "COLUMBIA",
    agencyCounty: { value: "40", description: "Richland" },
    agencyName: "COLUMBIA POLICE DEPARTMENT",
    natureChangingLanesUnlawfully: true,
    natureContactOnly: true,
    natureDefectiveEquipment: true,
    natureDisregardingStopSign: true,
    natureDisregardingTrafficSignal: true,
    natureDriversLicenseViolation: true,
    natureFailureToDimLights: true,
    natureFollowingTooClose: true,
    natureHandsFreeViolation: true,
    natureImmigrationStop: true,
    natureImproperBacking: true,
    natureImproperLaneUse: true,
    natureImproperLights: true,
    natureImproperPassing: true,
    natureImproperTurn: true,
    natureNoRightOfWay: true,
    natureOther: true,
    natureOtherSpecify: "OBSTRUCTED PLATE",
    naturePedestrian: true,
    natureSeatBeltViolation: true,
    natureSpeeding: true,
    natureVehicleLicenseViolation: true,
    officerIssuedBy: "R. ELLIS",
    officerRank: "SERGEANT",
    officerScCjaNumber: "SC-99812",
    personDateOfBirth: "07/04/1988",
    personDriverLicenseNumber: "SC1234567",
    personFirstName: "DANA",
    personGender: { value: "F", description: "Female" },
    personLastName: "WHITFIELD",
    personLatitude: "34.0007",
    personLicensedState: { value: "SC", description: "South Carolina" },
    personLongitude: "-81.0348",
    personMiddleInitial: "R",
    personRace: { value: "W", description: "White" },
    primaryReasonBolo: true,
    primaryReasonMotoristAssistance: true,
    primaryReasonMovingViolation: true,
    primaryReasonNonMovingViolation: true,
    primaryReasonOtherSpecify: "WELFARE CHECK",
    primaryReasonSuspiciousActivity: true,
    primaryReasonTrafficCollision: true,
    routeNumberOrName: "I-26",
    routeType: "INTERSTATE",
    searchesBasisOtherSpecify: "PLAIN VIEW",
    searchesConsentGivenNo: true,
    searchesConsentGivenYes: true,
    searchesConsentGiven: true,
    searchesConsentSearchRequestedNo: true,
    searchesConsentSearchRequestedYes: true,
    searchesConsentSearchRequested: true,
    searchesIncidentToArrest: true,
    searchesInventoryVehicleTowed: true,
    searchesMadeByConsent: true,
    searchesOfDriver: true,
    searchesOfPassenger: true,
    searchesOfPedestrian: true,
    searchesOfVehicle: true,
    searchesProbableCause: true,
    stopCadCallNumber: "CAD-20260131-0042",
    stopCounty: { value: "40", description: "Richland" },
    stopDate: "01/31/2026",
    stopTime: "13:42",
    vehicleCmv: true,
    vehicleLicenseNumber: "TRK-4417",
    vehicleMake: { value: "FORD", description: "Ford" },
    vehicleModel: { value: "F15", description: "F-150" },
    vehicleState: { value: "SC", description: "South Carolina" },
    vehicleYear: 2019,
    warningNumber: "WARNING-NUMBER"
};

describe("PublicContactOrWarningMapper", () => {
    const mapper = new PublicContactOrWarningMapper();
    let form: PublicContactOrWarningFormModel;

    beforeEach(async () => {
        form = await createForm();
    });

    describe("a round trip", () => {
        /** Everything answered has to survive a write and read back. */
        it("returns every field it was given", async () => {
            expect(mapper.extract(await mapper.populate(form, { data }))).toEqual(data);
        });

        it("survives a second trip unchanged", async () => {
            const once = mapper.extract(await mapper.populate(form, { data }));
            const twice = mapper.extract(await mapper.populate(await createForm(), { data: once }));

            expect(twice).toEqual(once);
        });

        it("carries an option field's code and description both ways", async () => {
            const extracted = mapper.extract(await mapper.populate(form, { data: { vehicleMake: { value: "FORD", description: "Ford" } } }));

            expect(extracted.vehicleMake).toEqual({ value: "FORD", description: "Ford" });
        });
    });

    describe("extract", () => {
        it("reports every field of a new form at its default", () => {
            const extracted = mapper.extract(form);

            expect(extracted.agencyName).toBe("");
            expect(extracted.natureSpeeding).toBe(false);
        });

        it("reports an unanswered number as null rather than omitting it", async () => {
            expect(mapper.extract(await mapper.populate(form, { data: { personFirstName: "Dana" } })).vehicleYear).toBeNull();
        });

        it("reports an unticked checkbox as false rather than omitting it", async () => {
            const extracted = mapper.extract(await mapper.populate(form, { data: { natureSpeeding: true } }));

            expect(extracted.natureSpeeding).toBe(true);
            expect(extracted.natureImproperTurn).toBe(false);
        });

        /** An option field is empty only when both halves are blank, so a code with no description still reports. */
        it("reports an option field carrying only a code", async () => {
            const extracted = mapper.extract(await mapper.populate(form, { data: { vehicleState: { value: "SC", description: "" } } }));

            expect(extracted.vehicleState).toEqual({ value: "SC", description: "" });
        });
    });

    describe("populate", () => {
        it("leaves a field the data does not mention at the value it already held", async () => {
            const once = await mapper.populate(form, { data: { personFirstName: "Dana" } });
            const twice = await mapper.populate(once, { data: { personLastName: "Whitfield" } });

            expect(mapper.extract(twice).personFirstName).toBe("DANA");
        });

        it("returns a new form rather than changing the one it was given", async () => {
            const populated = await mapper.populate(form, { data: { personFirstName: "Dana" } });

            expect(populated).not.toBe(form);
            expect(mapper.extract(form).personFirstName).toBe("");
        });

        /** Only the agency section honors `readOnlyFields` today. */
        describe("readOnlyFields", () => {
            function agencySection(populated: PublicContactOrWarningFormModel) {
                return populated.getRecordPageCollection().getFirstPage<RecordPageModel>().getAgencySection();
            }

            it("disables a field marked true in readOnlyFields", async () => {
                const populated = await mapper.populate(form, { data: { agencyName: "Columbia Police Department" }, readOnlyFields: { agencyName: true } });

                expect(agencySection(populated).getAgencyName().getIsEnabled()).toBe(false);
            });

            it("leaves a defaulted field editable when it is not marked in readOnlyFields", async () => {
                const populated = await mapper.populate(
                    form,
                    { data: { agencyCity: "Columbia", agencyName: "Columbia Police Department" }, readOnlyFields: { agencyName: true } });

                expect(agencySection(populated).getCity().getIsEnabled()).toBe(true);
            });

            it("leaves every field editable when readOnlyFields is omitted", async () => {
                const populated = await mapper.populate(form, { data: { agencyName: "Columbia Police Department" } });

                expect(agencySection(populated).getAgencyName().getIsEnabled()).toBe(true);
            });
        });
    });
});
