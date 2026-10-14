import { describe, it } from "vitest";

import { ViolatorSection } from "../../../src/components/citation-page/violator-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("ViolatorSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(citationPage, page => page.violatorSection, ViolatorSection));
    });
});
