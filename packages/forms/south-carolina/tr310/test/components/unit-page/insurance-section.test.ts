import { describe, it } from "vitest";

import { InsuranceSection } from "../../../src/components/unit-page/insurance-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("InsuranceSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(unitPage, page => page.insuranceSection, InsuranceSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.cdlRequired, TR310ValueListId.cdlRequirement],
                [section.towed, TR310ValueListId.towStatus]
            ]
        });
    });
});
