import { describe, it } from "vitest";

import TrialViolationLocationSection from "../../../src/components/trial-page/violation-location-section";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

describe("TrialViolationLocationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(trialPage, page => page.violationLocationSection, TrialViolationLocationSection));
    });
});
