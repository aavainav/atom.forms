import { describe, it } from "vitest";

import { NarrativeOfficerSection } from "../../../src/components/narrative-page/narrative-officer-section";
import { expectEveryBoxWritesItsField, mountSection, narrativePage } from "../../fixtures/section";

describe("NarrativeOfficerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(narrativePage, page => page.narrativeOfficerSection, NarrativeOfficerSection));
    });
});
