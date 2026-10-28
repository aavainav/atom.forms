import { describe, it } from "vitest";

import TrialCourtSection from "../../../src/components/trial-page/court-section";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

describe("TrialCourtSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(trialPage, page => page.courtSection, TrialCourtSection));
    });
});
