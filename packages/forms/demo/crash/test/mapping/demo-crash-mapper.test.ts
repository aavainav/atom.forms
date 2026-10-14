import { describe, expect, it } from "vitest";

import { IDemoCrashData, IDemoCrashPassengerData, IDemoCrashPersonData, IDemoCrashUnitData } from "../../src/mapping/demo-crash-data";
import { DemoCrashMapper } from "../../src/mapping/demo-crash-mapper";
import { createForm } from "../fixtures/form";

/** An empty passenger row, as a person page reports each row it holds. */
const emptyPassenger: Required<IDemoCrashPassengerData> = {
    dateOfBirth: "", firstName: "", injuryStatus: { value: "", description: "" }, lastName: "", personNumber: "", seatingPosition: "", unitNumber: ""
};

/** A passenger in the first row, numbered as the form numbers them: after their person, in their person's unit. */
const passenger: Required<IDemoCrashPassengerData> = {
    dateOfBirth: "2012-08-19",
    firstName: "Kai",
    injuryStatus: { value: "C", description: "POSSIBLE INJURY" },
    lastName: "Whitfield",
    personNumber: "2",
    seatingPosition: "Rear left",
    unitNumber: "1"
};

/** A value for every field, distinct and drawn from its own field; the numbers are those the form would give, since it writes over any a record brings. */
const person: Required<IDemoCrashPersonData> = {
    passengers: [passenger, emptyPassenger, emptyPassenger],
    personAddress: "1 Elm St",
    personCity: "Columbia",
    personDateOfBirth: "1990-05-04",
    personFirstName: "Dana",
    personHeaderPersonNumber: "1",
    personHeaderUnitId: "unit-a",
    personHeaderUnitNumber: "1",
    personInjuryStatus: { value: "O", description: "NO APPARENT INJURY" },
    personLastName: "Whitfield",
    personState: { value: "SC", description: "SOUTH CAROLINA" },
    personZipCode: "29201"
};

const unit: Required<IDemoCrashUnitData> = {
    unitHeaderUnitId: "unit-a",
    unitHeaderUnitNumber: "1",
    vehicleMake: { value: "FORD", description: "Ford" },
    vehicleModel: { value: "F150", description: "F-150" },
    vehiclePlate: "ABC 123",
    vehiclePlateState: { value: "SC", description: "SOUTH CAROLINA" },
    vehicleYear: 2019
};

const data: Required<IDemoCrashData> = {
    collisionCity: "Columbia",
    collisionDate: "2026-01-31",
    collisionLocation: "Main St at 1st Ave",
    collisionTime: "1342",
    conditionsLight: { value: "1", description: "DAYLIGHT" },
    conditionsWeather: { value: "3", description: "RAIN" },
    diagramContent: { image: "data:image/svg+xml,<svg/>", vendor: "sketch-pad" },
    headerReportNumber: "DCR-2026-0001",
    narrativeText: "Unit 1 failed to stop at the light.",
    officerBadgeNumber: "4471",
    officerName: "Sgt. Rivera",
    persons: [person],
    units: [unit]
};

const mapper = new DemoCrashMapper();

describe("DemoCrashMapper", () => {
    describe("a round trip", () => {
        it("returns every field it was given", async () => {
            expect(mapper.extract(await mapper.populate(await createForm(), { data }))).toEqual(data);
        });

        it("survives a second trip unchanged", async () => {
            const once = mapper.extract(await mapper.populate(await createForm(), { data }));

            expect(mapper.extract(await mapper.populate(await createForm(), { data: once }))).toEqual(once);
        });
    });

    describe("populate", () => {
        it("adds a person and unit page for each record, keeping the link between them", async () => {
            const two: IDemoCrashData = {
                persons: [{ personHeaderUnitId: "unit-a" }, { personHeaderUnitId: "unit-b" }],
                units: [{ unitHeaderUnitId: "unit-a" }, { unitHeaderUnitId: "unit-b" }]
            };
            const form = await mapper.populate(await createForm(), { data: two });

            expect(form.getPersonPages()).toHaveLength(2);
            expect(form.getLinkedPages(form.pageLinks[0], form.getPersonPages()[1])).toEqual([form.getUnitPages()[1]]);
        });

        it("leaves a field the data does not mention at the value it already held", async () => {
            const form = await createForm();
            const stamped = form.getCollisionPage().getCollisionSection().getDate().getValue();

            const populated = await mapper.populate(form, { data: { narrativeText: "Rear-ended at the light." } });

            expect(populated.getCollisionPage().getCollisionSection().getDate().getValue()).toBe(stamped);
        });
    });
});
