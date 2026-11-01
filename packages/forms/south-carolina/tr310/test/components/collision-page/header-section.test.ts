import { describe, it } from "vitest";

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
});
