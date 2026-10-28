import { describe, it } from "vitest";

import { ComplaintSection } from "../../../src/components/complaint-page/complaint-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("ComplaintSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.complaintSection, ComplaintSection));
    });
});
