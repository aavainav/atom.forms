import { describe, it } from "vitest";

import { HeaderSection } from "../../../src/components/collision-page/header-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("HeaderSection", () => {
    it("draws the report number closed, since the host deals it", async () => {
        const mounted = await mountSection(collisionPage, page => page.headerSection, HeaderSection);

        await expectEveryBoxWritesItsField(mounted, { closed: [mounted.section().reportNumber] });
    });
});
