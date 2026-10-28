import { describe, it } from "vitest";

import { DescriptionSection } from "../../../src/components/complaint-page/description-section";
import { OKTrafficValueListId } from "../../../src/value-lists";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("DescriptionSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(complaintPage, page => page.descriptionSection, DescriptionSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.sex, OKTrafficValueListId.sex]
            ]
        });
    });
});
