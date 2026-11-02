import { describe, it } from "vitest";

import TrialViolationLocationSection from "../../../src/components/trial-page/violation-location-section";
import { S438ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

describe("TrialViolationLocationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(trialPage, page => page.violationLocationSection, TrialViolationLocationSection);

        await expectEveryBoxWritesItsField(mounted, { lists: [[mounted.section().county, S438ValueListId.county]] });
    });
});
