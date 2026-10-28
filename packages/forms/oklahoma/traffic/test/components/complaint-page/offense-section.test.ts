import { describe, it } from "vitest";

import { OffenseSection } from "../../../src/components/complaint-page/offense-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("OffenseSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.offenseSection, OffenseSection));
    });
});
