import { describe, expect, it } from "vitest";

import { HeaderSection } from "../../../src/components/collision-page/header-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("HeaderSection", () => {
    /** The host deals the number and keeps the version, and the form counts the pages and units. */
    it("draws a box for each of its fields, each writing to its own field, the numbers and counts closed", async () => {
        const mounted = await mountSection(collisionPage, page => page.headerSection, HeaderSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            closed: [section.crashReportNumber, section.version, section.pageNumber, section.pageCount, section.unitCount]
        });
    });

    /** Each time sits under its date as one box on paper, so it carries no label and says what it is in its placeholder; no date format fits its box, so the date's is in its hint. */
    it("draws each date over an unlabelled time, the time saying it is one while empty", async () => {
        const mounted = await mountSection(collisionPage, page => page.headerSection, HeaderSection);
        const section = mounted.section();
        const label = (box: HTMLElement | null) => document.querySelector(`label[for="${box?.id}"]`);

        for (const [date, time, dateField] of [
            [section.officerNotifiedDate, section.officerNotifiedTime, section.getOfficerNotifiedDate()],
            [section.officerArrivedDate, section.officerArrivedTime, section.getOfficerArrivedDate()],
            [section.roadwayClearedDate, section.roadwayClearedTime, section.getRoadwayClearedDate()]
        ] as const) {
            expect(mounted.box(date)?.getAttribute("placeholder")).toBeNull();
            expect(label(mounted.box(date))).not.toBeNull();
            expect(dateField.getHints().join()).toMatch(/date, MM\/DD\/YYYY, not in the future/);
            expect(mounted.box(time)?.getAttribute("placeholder")).toBe("HHMM");
            expect(label(mounted.box(time))).toBeNull();
        }
    });
});
