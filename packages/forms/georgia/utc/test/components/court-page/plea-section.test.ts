import { describe, it } from "vitest";

import { PleaSection } from "../../../src/components/court-page/plea-section";
import { courtPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("PleaSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(courtPage, page => page.pleaSection, PleaSection));
    });
});
