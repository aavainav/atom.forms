import { describe, it } from "vitest";

import TrialOwnerSection from "../../../src/components/trial-page/owner-section";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

describe("TrialOwnerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(trialPage, page => page.ownerSection, TrialOwnerSection));
    });
});
