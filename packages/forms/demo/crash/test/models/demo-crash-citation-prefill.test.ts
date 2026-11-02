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

        expect(form.getCitationCandidates()).toEqual([{ pageId: "person-a", title: "Person 1: DANA WHITFIELD" }]);
    });

    it("names a person not yet named by number alone", async () => {
        const form = await createForm();

        expect(form.getCitationCandidates().map(candidate => candidate.title)).toEqual(["Person 1"]);
    });

    it("carries the person, their unit's vehicle and the collision, as the crash wrote them", async () => {
        const prefill = (await savedReport()).getCitationPrefill("person-a");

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

    it("names the report and the person it came from", async () => {
        const form = await savedReport();

        expect(form.getCitationPrefill("person-a")?.source).toEqual({
            identity: { name: form.name, version: form.version },
            id: "crash-1",
            pageId: "person-a",
            reportNumber: "DCR-2026-0001"
        });
    });

    /** A report never saved has no id that will last, so there is nothing yet to link to. */
    it("gives nothing for a report never saved", async () => {
        const form = await createForm();
        const [candidate] = form.getCitationCandidates();

        expect(form.getCitationPrefill(candidate.pageId)).toBeUndefined();
    });

    it("gives nothing for a person the report does not hold", async () => {
        expect((await savedReport()).getCitationPrefill("person-z")).toBeUndefined();
    });
});
