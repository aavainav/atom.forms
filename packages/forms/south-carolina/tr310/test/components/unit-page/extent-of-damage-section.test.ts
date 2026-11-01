import { describe, it } from "vitest";

import { ExtentOfDamageSection } from "../../../src/components/unit-page/extent-of-damage-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("ExtentOfDamageSection", () => {
    it("draws a box for the vehicle's extent of damage, writing to its own field", async () => {
        const mounted = await mountSection(unitPage, page => page.vehicleSection, ExtentOfDamageSection);
        const { damageExtent } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { lists: [[damageExtent, TR310ValueListId.damageExtent]], only: [damageExtent] });
    });
});
