import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import TrialCourtSection from "../../../src/components/trial-page/court-section";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

describe("TrialCourtSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(trialPage, page => page.courtSection, TrialCourtSection);

        await expectEveryBoxWritesItsField(mounted, { lists: [[mounted.section().state, ValueListId.state]] });
    });
});
