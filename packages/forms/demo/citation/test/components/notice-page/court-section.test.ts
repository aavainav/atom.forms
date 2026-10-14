import { describe, it } from "vitest";

import { CourtSection } from "../../../src/components/notice-page/court-section";
import { noticePage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CourtSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(noticePage, page => page.courtSection, CourtSection));
    });
});
