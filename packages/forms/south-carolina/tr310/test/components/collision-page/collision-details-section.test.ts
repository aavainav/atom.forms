import { describe, it } from "vitest";

import { CollisionDetailsSection } from "../../../src/components/collision-page/collision-details-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CollisionDetailsSection", () => {
    it("draws a box for each of the three questions, each writing to its own field", async () => {
        const mounted = await mountSection(collisionPage, page => page.collisionSection, CollisionDetailsSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.secondaryCrash, TR310ValueListId.yesNoUnknown],
                [section.privatePropertyCollision, TR310ValueListId.yesNoUnknown],
                [section.totalDamageOverThreshold, TR310ValueListId.yesNoUnknown]
            ],
            only: [section.secondaryCrash, section.privatePropertyCollision, section.totalDamageOverThreshold]
        });
    });
});
