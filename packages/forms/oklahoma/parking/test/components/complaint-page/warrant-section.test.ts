import { describe, it } from "vitest";

import { WarrantSection } from "../../../src/components/complaint-page/warrant-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("WarrantSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.warrantSection, WarrantSection));
    });
});
