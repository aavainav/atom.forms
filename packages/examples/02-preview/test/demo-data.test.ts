import { afterEach, describe, expect, it, vi } from "vitest";

import { createDemoCitation, createDemoCrash, createDemoDataManager, createDemoWarning, DemoForm, DemoRecord } from "../src/demo-data";

/** Each form, the record it opens on, and the first two numbers it deals in 2026. */
const forms: ReadonlyArray<[DemoForm, (today: Date) => DemoRecord, string, string]> = [
    ["Demo Citation", createDemoCitation, "DC-2026-0001", "DC-2026-0002"],
    ["Demo Crash Report", createDemoCrash, "2600001", "2600002"],
    ["Demo Warning", createDemoWarning, "W2600001", "W2600002"]
];

/** A form's identity, as the report editor asks for a number. */
const identity = { name: "Demo Citation", version: "1.0" };

/** A form's first page, as the report editor asks for its number. */
const firstPage = { page: "citation-page", pageOrdinal: 0 };

describe("createDemoDataManager", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it.each(forms)("opens the %s on its record, written today", async (form, createRecord) => {
        vi.setSystemTime(new Date(2026, 11, 20, 9, 30));

        const result = await createDemoDataManager(form).record.read("open");

        expect(result?.data).toEqual(createRecord(new Date(2026, 11, 20)));
    });

    it.each(forms)("starts a new %s blank", async form => {
        expect(await createDemoDataManager(form).record.read("new")).toBeUndefined();
    });

    it.each(forms)("deals the %s's numbers in turn, each manager counting from one", async (form, _, first, second) => {
        vi.setSystemTime(new Date(2026, 11, 20));
        const manager = createDemoDataManager(form);

        expect(await manager.numbers?.assign(identity, firstPage)).toBe(first);
        expect(await manager.numbers?.assign(identity, { ...firstPage, pageOrdinal: 1 })).toBe(second);
        expect(await createDemoDataManager(form).numbers?.assign(identity, firstPage)).toBe(first);
    });

    it("hands its audit records to the framing page", async () => {
        const post = vi.spyOn(window.parent, "postMessage").mockImplementation(() => undefined);

        await createDemoDataManager("Demo Crash Report").audit?.write([]);

        expect(post).toHaveBeenCalledWith({ records: [], type: "audit" }, window.location.origin);
    });

    it("refuses a form the page doesn't set up, naming those it does", () => {
        expect(() => createDemoDataManager("Demo Crash" as DemoForm)).toThrow("\"Demo Crash\" isn't a form the preview can open: try \"Demo Citation\", \"Demo Crash Report\", \"Demo Warning\".");
    });
});

describe("createDemoCitation", () => {
    it("dates every charge the day given, and the court date six weeks on", () => {
        const citation = createDemoCitation(new Date(2026, 11, 20));
        const charges = [citation, ...citation.additionalCharges ?? []];

        expect(charges.map(charge => charge.chargeViolationDate)).toEqual(["2026-12-20", "2026-12-20"]);
        expect(citation.courtDate).toBe("2027-01-31");
    });

    it("leaves the citation numbers to the host's sequence", () => {
        const citation = createDemoCitation(new Date(2026, 11, 20));
        const charges = [citation, ...citation.additionalCharges ?? []];

        expect(charges.map(charge => charge.chargeCitationNumber)).toEqual([undefined, undefined]);
    });
});

describe("createDemoCrash", () => {
    it("dates the collision the day given", () => {
        expect(createDemoCrash(new Date(2026, 11, 20)).collisionDate).toBe("2026-12-20");
    });

    it("leaves the report number to the host's sequence", () => {
        expect(createDemoCrash(new Date(2026, 11, 20)).headerReportNumber).toBeUndefined();
    });
});

describe("createDemoWarning", () => {
    it("dates the stop the day given", () => {
        expect(createDemoWarning(new Date(2026, 11, 20)).stopDate).toBe("2026-12-20");
    });

    it("leaves the warning number to the host's sequence", () => {
        expect(createDemoWarning(new Date(2026, 11, 20)).headerWarningNumber).toBeUndefined();
    });
});
