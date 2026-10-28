import { describe, it } from "vitest";

import { DescriptionSection } from "../../../src/components/complaint-page/description-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("DescriptionSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.descriptionSection, DescriptionSection));
    });
});
