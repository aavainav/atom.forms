import { describe, it } from "vitest";

import { CollisionSection } from "../../../src/components/collision-page/collision-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CollisionSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(collisionPage, page => page.collisionSection, CollisionSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.county, TR310ValueListId.county],
                [section.secondaryCrash, TR310ValueListId.yesNoUnknown],
                [section.privatePropertyCollision, TR310ValueListId.yesNoUnknown],
                [section.totalDamageOverThreshold, TR310ValueListId.yesNoUnknown]
            ]
        });
    });
});
