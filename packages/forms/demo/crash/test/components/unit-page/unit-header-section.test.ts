import { describe, it } from "vitest";

import { UnitHeaderSection } from "../../../src/components/unit-page/unit-header-section";
import { unitPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("UnitHeaderSection", () => {
    it("draws the Unit # closed, since the form numbers it", async () => {
        const mounted = await mountSection(unitPage, page => page.unitHeaderSection, UnitHeaderSection);

        await expectEveryBoxWritesItsField(mounted, { closed: [mounted.section().unitNumber] });
    });
});
