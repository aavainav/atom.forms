import { describe, expect, it } from "vitest";

import { DemoWarningMapper } from "../../src/mapping/demo-warning-mapper";
import { data } from "../fixtures/data";
import { createForm } from "../fixtures/form";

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
