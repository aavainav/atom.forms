import { describe, it } from "vitest";

import { NarrativeSection } from "../../../src/components/narrative-page/narrative-section";
import { narrativePage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("NarrativeSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(narrativePage, page => page.narrativeSection, NarrativeSection));
    });
});
