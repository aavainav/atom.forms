import { describe, it } from "vitest";

import { DefendantSection } from "../../../src/components/complaint-page/defendant-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("DefendantSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.defendantSection, DefendantSection));
    });
});
