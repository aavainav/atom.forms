import { describe, it } from "vitest";

import { CourtActionSection } from "../../../src/components/court-page/court-action-section";
import { courtPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CourtActionSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(courtPage, page => page.courtActionSection, CourtActionSection));
    });
});
