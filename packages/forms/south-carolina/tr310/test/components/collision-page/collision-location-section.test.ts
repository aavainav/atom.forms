import { describe, it } from "vitest";

import { CollisionLocationSection } from "../../../src/components/collision-page/collision-location-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CollisionLocationSection", () => {
    it("draws a box for the city or town, writing to its own field", async () => {
        const mounted = await mountSection(collisionPage, page => page.collisionSection, CollisionLocationSection);

        await expectEveryBoxWritesItsField(mounted, { only: [mounted.section().cityOrTown] });
    });
});
