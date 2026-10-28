import { describe, it } from "vitest";

import { OfficerSection } from "../../../src/components/citation-page/officer-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("OfficerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(citationPage, page => page.officerSection, OfficerSection));
    });
});
