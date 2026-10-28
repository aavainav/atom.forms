import { describe, it } from "vitest";

import { CourtSection } from "../../../src/components/citation-page/court-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CourtSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(citationPage, page => page.courtSection, CourtSection));
    });
});
