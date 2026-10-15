import { describe, expect, it } from "vitest";

import { IDemoCrashData } from "../../src/mapping/demo-crash-data";
import { DemoCrashMapper } from "../../src/mapping/demo-crash-mapper";
import { data } from "../fixtures/data";
import { createForm } from "../fixtures/form";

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
