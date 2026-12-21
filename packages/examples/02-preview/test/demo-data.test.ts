import { afterEach, describe, expect, it, vi } from "vitest";

import { createDemoCitation, createDemoDataManager } from "../src/demo-data";

/** The citation's identity, as the report editor asks for a number. */
const identity = { name: "Demo Citation", version: "1.0" };

/** The first citation page, as the report editor asks for its number. */
const firstPage = { page: "citation-page", pageOrdinal: 0 };

describe("createDemoDataManager", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it("opens on the demo citation, written today", async () => {
        vi.setSystemTime(new Date(2026, 11, 20, 9, 30));

        const result = await createDemoDataManager().record.read("open");

        expect(result?.data).toEqual(createDemoCitation(new Date(2026, 11, 20)));
    });

    it("starts a new citation blank", async () => {
        expect(await createDemoDataManager().record.read("new")).toBeUndefined();
    });

    it("deals citation numbers in turn, each manager counting from one", async () => {
        vi.setSystemTime(new Date(2026, 11, 20));
        const manager = createDemoDataManager();

        expect(await manager.assignNumber!(identity, firstPage)).toBe("DC-2026-0001");
        expect(await manager.assignNumber!(identity, { ...firstPage, pageOrdinal: 1 })).toBe("DC-2026-0002");
        expect(await createDemoDataManager().assignNumber!(identity, firstPage)).toBe("DC-2026-0001");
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
