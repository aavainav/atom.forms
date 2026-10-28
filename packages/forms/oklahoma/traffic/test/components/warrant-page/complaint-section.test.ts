import { describe, it } from "vitest";

import { ComplaintSection } from "../../../src/components/warrant-page/complaint-section";
import { expectEveryBoxWritesItsField, mountSection, warrantPage } from "../../fixtures/section";

describe("ComplaintSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(warrantPage, page => page.complaintSection, ComplaintSection));
    });
});
