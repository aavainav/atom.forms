import { describe, it } from "vitest";

import { NarrativeHeaderSection } from "../../../src/components/narrative-page/narrative-header-section";
import { expectEveryBoxWritesItsField, mountSection, narrativePage } from "../../fixtures/section";

describe("NarrativeHeaderSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(narrativePage, page => page.narrativeHeaderSection, NarrativeHeaderSection));
    });
});
