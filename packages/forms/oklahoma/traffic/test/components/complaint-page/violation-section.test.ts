import { describe, it } from "vitest";

import { ViolationSection } from "../../../src/components/complaint-page/violation-section";
import { OKTrafficValueListId } from "../../../src/value-lists";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("ViolationSection", () => {
    /** The form stamps today's date as the date of the offense and closes the box. */
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(complaintPage, page => page.violationSection, ViolationSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            closed: [section.date],
            lists: [
                [section.county, OKTrafficValueListId.county],
                [section.isBlock, OKTrafficValueListId.yesNo]
            ]
        });
    });
});
