import { describe, expect, it } from "vitest";

import { DemoCrashFormModel } from "../../src/models/demo-crash-form";
import { data } from "../fixtures/data";
import { createForm } from "../fixtures/form";

/** The full report as saved once: a record's id and revision, and every field answered. */
async function savedReport(): Promise<DemoCrashFormModel> {
    return new DemoCrashFormModel({ id: "crash-1", revision: 1 }).initialize().then(form => form.populate({ data: { ...form.extractData(), ...data } }));
}

describe("DemoCrashFormModel's citation prefill", () => {
    it("offers every person page, named by number and name", async () => {
        const form = await savedReport();

        expect(form.getPrefillCandidates()).toEqual([{ formPageId: form.getPersonPages()[0].id, pageId: "person-a", title: "Person 1: DANA WHITFIELD" }]);
    });

    it("names a person not yet named by number alone", async () => {
        const form = await createForm();

        expect(form.getPrefillCandidates().map(candidate => candidate.title)).toEqual(["Person 1"]);
    });

    it("carries the person, their unit's vehicle and the collision, as the crash wrote them", async () => {
        const prefill = (await savedReport()).getPrefill("person-a");

        expect(prefill?.person).toEqual({
            address: "1 ELM ST",
            city: "COLUMBIA",
            dateOfBirth: "1990-05-04",
            firstName: "DANA",
            lastName: "WHITFIELD",
            state: { value: "SC", description: "SOUTH CAROLINA" },
            zipCode: "29201"
        });
        expect(prefill?.vehicle).toEqual({
            make: { value: "FORD", description: "Ford" },
            model: { value: "F150", description: "F-150" },
            plate: "ABC 123",
            plateState: { value: "SC", description: "SOUTH CAROLINA" },
            year: 2019
        });
        expect(prefill?.incident).toEqual({ city: "COLUMBIA", date: "2026-01-31", location: "MAIN ST AT 1ST AVE", time: "1342" });
    });

    /** The demo's people are all drivers, so their unit's charges are theirs. */
    it("carries the charges on the person's unit, its filled rows in order", async () => {
        expect((await savedReport()).getPrefill("person-a")?.violations).toEqual([{ description: "SPEEDING", statute: "DC 1-101" }]);
    });

    it("carries no charges for a person whose unit has none written", async () => {
        const form = await new DemoCrashFormModel({ id: "crash-1", revision: 1 }).initialize();
        const personId = form.getPersonPages()[0].getPersonHeaderSection().getPersonId().getValue();

        expect(form.getPrefill(personId)?.violations).toEqual([]);
    });

    it("names the report and the person it came from", async () => {
        const form = await savedReport();

        expect(form.getPrefill("person-a")?.source).toEqual({
            identity: { name: form.name, version: form.version },
            id: "crash-1",
            pageId: "person-a",
            reportNumber: "DCR-2026-0001"
        });
    });

    it("gives nothing for a person the report does not hold", async () => {
        expect((await savedReport()).getPrefill("person-z")).toBeUndefined();
    });
});
