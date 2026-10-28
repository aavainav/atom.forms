import { describe, it } from "vitest";

import { JudgmentSection } from "../../../src/components/court-page/judgment-section";
import { courtPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("JudgmentSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(courtPage, page => page.judgmentSection, JudgmentSection));
    });
});
