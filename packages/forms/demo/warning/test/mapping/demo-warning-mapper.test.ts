import { describe, expect, it } from "vitest";

import { IDemoWarningData } from "../../src/mapping/demo-warning-data";
import { DemoWarningMapper } from "../../src/mapping/demo-warning-mapper";
import { createForm } from "../fixtures/form";

/** Every value distinct and drawn from its own field, text in capitals as the boxes keep it, so one written into a neighbouring box shows as a mismatch; `Required<...>` makes a forgotten one fail `yarn test-types`. */
const data: Required<IDemoWarningData> = {
    headerWarningNumber: "W2600001",
    officerBadgeNumber: "4471",
    officerIssuedDate: "2026-01-31",
    officerIssuedTime: "1355",
    officerName: "SGT. RIVERA",
    personAddress: "1 ELM ST",
    personCity: "COLUMBIA",
    personDateOfBirth: "1990-05-04",
    personFirstName: "DANA",
    personLastName: "WHITFIELD",
    personSex: { value: "F", description: "FEMALE" },
    personState: { value: "SC", description: "SOUTH CAROLINA" },
    personZipCode: "29201",
    reasonEquipment: false,
    reasonLaneUse: true,
    reasonOther: true,
    reasonOtherSpecify: "EXPIRED TAG",
    reasonSeatBelt: false,
    reasonSpeeding: true,
    stopDate: "2026-01-30",
    stopLocation: "MAIN ST AT 1ST AVE",
    stopTime: "1342",
    vehicleMake: { value: "FORD", description: "Ford" },
    vehicleModel: { value: "F150", description: "F-150" },
    vehiclePlate: "ABC 123",
    vehiclePlateState: { value: "GA", description: "GEORGIA" },
    vehicleYear: 2019
};

const mapper = new DemoWarningMapper();

describe("DemoWarningMapper", () => {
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
        it("leaves a field the data does not mention at the value it already held", async () => {
            const form = await mapper.populate(await createForm(), { data: { stopLocation: "Main St" } });

            const populated = await mapper.populate(form, { data: { personLastName: "Whitfield" } });

            expect(populated.getWarningPage().getStopSection().getLocation().getValue()).toBe("MAIN ST");
        });

        it("locks a field the host marks read-only", async () => {
            const populated = await mapper.populate(await createForm(), { data: { personLastName: "Whitfield" }, readOnlyFields: { personLastName: true } });

            expect(populated.getWarningPage().getPersonSection().getLastName().getIsEnabled()).toBe(false);
        });
    });
});
