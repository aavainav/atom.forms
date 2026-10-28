import { describe, it } from "vitest";

import { OfficerSection } from "../../../src/components/complaint-page/officer-section";
import { OKTrafficValueListId } from "../../../src/value-lists";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("OfficerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(complaintPage, page => page.officerSection, OfficerSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.bodyWornCamera, OKTrafficValueListId.yesNo],
                [section.secondBodyWornCamera, OKTrafficValueListId.yesNo]
            ]
        });
    });
});
