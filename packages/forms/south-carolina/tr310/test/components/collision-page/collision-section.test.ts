import { describe, it } from "vitest";

import { CollisionSection } from "../../../src/components/collision-page/collision-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CollisionSection", () => {
    /** The section's other boxes are drawn by the collision details, location and crash information parts. */
    it("draws a box for the date, time and county, each writing to its own field", async () => {
        const mounted = await mountSection(collisionPage, page => page.collisionSection, CollisionSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [[section.county, TR310ValueListId.county]],
            only: [section.date, section.time, section.county]
        });
    });
});
