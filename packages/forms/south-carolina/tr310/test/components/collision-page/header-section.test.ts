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

    /** Each time sits under its date as one box on paper, so it carries no label and says what it is in its placeholder. */
    it("draws each date over an unlabelled time, each saying its format while empty", async () => {
        const mounted = await mountSection(collisionPage, page => page.headerSection, HeaderSection);
        const section = mounted.section();
        const label = (box: HTMLElement | null) => document.querySelector(`label[for="${box?.id}"]`);

        for (const [date, time] of [
            [section.officerNotifiedDate, section.officerNotifiedTime],
            [section.officerArrivedDate, section.officerArrivedTime],
            [section.roadwayClearedDate, section.roadwayClearedTime]
        ]) {
            expect(mounted.box(date)?.getAttribute("placeholder")).toBe("MM/DD/YYYY");
            expect(label(mounted.box(date))).not.toBeNull();
            expect(mounted.box(time)?.getAttribute("placeholder")).toBe("HHMM");
            expect(label(mounted.box(time))).toBeNull();
        }
    });
});
