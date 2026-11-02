import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import TrialOwnerSection from "../../../src/components/trial-page/owner-section";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

describe("TrialOwnerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(trialPage, page => page.ownerSection, TrialOwnerSection);

        await expectEveryBoxWritesItsField(mounted, { lists: [[mounted.section().state, ValueListId.state]] });
    });
});
