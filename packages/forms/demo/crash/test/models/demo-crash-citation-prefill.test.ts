import { describe, expect, it } from "vitest";
import { IReportReference } from "@forms/core";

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

        expect(form.getCitationCandidates()).toEqual([{ formPageId: form.getPersonPages()[0].id, pageId: "person-a", title: "Person 1: DANA WHITFIELD" }]);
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

    it("gives nothing for a person the report does not hold", async () => {
        expect((await savedReport()).getCitationPrefill("person-z")).toBeUndefined();
    });
});

describe("DemoCrashFormModel's linked citations", () => {
    const citation: IReportReference = { id: "citation-1", identity: { name: "Demo Citation", version: "1.0" }, pageId: "person-a", reportNumber: "2026-0000000001" };

    it("holds none until the host gives them", async () => {
        expect((await savedReport()).linkedCitations).toEqual([]);
    });

    it("holds the citations given", async () => {
        const form = (await savedReport()).setLinkedCitations([citation]);

        expect(form.linkedCitations).toEqual([citation]);
    });

    it("saves them with the report", async () => {
        const data = (await savedReport()).setLinkedCitations([citation]).extractData();

        expect(data.linkedCitations).toEqual([citation]);
    });

    it("leaves them out of a report that has none", async () => {
        expect((await savedReport()).extractData()).not.toHaveProperty("linkedCitations");
    });

    it("takes them back from the saved data", async () => {
        const saved = (await savedReport()).setLinkedCitations([citation]).extractData();
        const reopened = await new DemoCrashFormModel({ id: "crash-1", revision: 1 }).initialize().then(form => form.populate({ data: saved }));

        expect(reopened.linkedCitations).toEqual([citation]);
    });

    /** The host adds the link to the saved record, so the officer has nothing to save. */
    it("leaves the report clean when one is added", async () => {
        const linked = (await savedReport()).clean().setLinkedCitations([citation]);

        expect(linked.getIsDirty()).toBe(false);
    });
});
