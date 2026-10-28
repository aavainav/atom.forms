import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { DefendantSection } from "../../../src/components/complaint-page/defendant-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("DefendantSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(complaintPage, page => page.defendantSection, DefendantSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.state, ValueListId.state]
            ]
        });
    });
});
