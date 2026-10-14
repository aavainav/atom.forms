import { describe, it } from "vitest";

import { CollisionSection } from "../../../src/components/collision-page/collision-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CollisionSection", () => {
    /** A new report stamps the date of the collision and closes its box. */
    it("draws a box for each of its fields, each writing to its own field, with the stamped date closed", async () => {
        const mounted = await mountSection(collisionPage, page => page.collisionSection, CollisionSection);

        await expectEveryBoxWritesItsField(mounted, { closed: [mounted.section().date] });
    });
});
