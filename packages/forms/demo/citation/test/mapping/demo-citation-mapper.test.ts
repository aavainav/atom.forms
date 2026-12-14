import { describe, expect, it } from "vitest";

import { DemoCitationMapper } from "../../src/mapping/demo-citation-mapper";
import { data } from "../fixtures/data";
import { createForm } from "../fixtures/form";

const mapper = new DemoCitationMapper();

describe("DemoCitationMapper", () => {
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
        it("creates a citation page per further charge, each with its own charge", async () => {
            const pages = (await mapper.populate(await createForm(), { data })).getCitationPages();

            expect(pages).toHaveLength(2);
            expect(pages.map(page => page.getChargeSection().getStatute().getValue())).toEqual(["DC 1-101", "DC 1-121"]);
        });

        /** A mapper creates its own pages, so the shared sections are its to write onto each. */
        it("writes the shared sections onto every page", async () => {
            const pages = (await mapper.populate(await createForm(), { data })).getCitationPages();

            expect(pages.map(page => page.getViolatorSection().getLastName().getValue())).toEqual(["WHITFIELD", "WHITFIELD"]);
        });

        /** Every charge is issued under a number of its own. */
        it("gives each page its own charge's citation number", async () => {
            const pages = (await mapper.populate(await createForm(), { data })).getCitationPages();

            expect(pages.map(page => page.getChargeSection().getCitationNumber().getValue())).toEqual(["DC-2026-0001", "DC-2026-0002"]);
        });

        it("leaves a field the data does not mention at the value it already held", async () => {
            const form = await createForm();
            const stamped = form.getCitationPages()[0].getChargeSection().getViolationDate().getValue();

            const populated = await mapper.populate(form, { data: { violatorLastName: "Whitfield" } });

            expect(populated.getCitationPages()[0].getChargeSection().getViolationDate().getValue()).toBe(stamped);
        });

        it("locks a field the host marks read-only", async () => {
            const populated = await mapper.populate(await createForm(), { data: { violatorLastName: "Whitfield" }, readOnlyFields: { violatorLastName: true } });

            expect(populated.getCitationPages()[0].getViolatorSection().getLastName().getIsEnabled()).toBe(false);
        });
    });

    describe("extract", () => {
        it("reports no additional charges for a citation with one violation", async () => {
            expect(mapper.extract(await createForm()).additionalCharges).toBeUndefined();
        });
    });
});
