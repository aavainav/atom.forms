import { describe, it } from "vitest";

import { ViolationSection } from "../../../src/components/citation-page/violation-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("ViolationSection", () => {
    /** The form stamps today's date as the date of violation and closes the box. */
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(citationPage, page => page.violationSection, ViolationSection);

        await expectEveryBoxWritesItsField(mounted, { closed: [mounted.section().date] });
    });
});
