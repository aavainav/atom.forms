import { describe, it } from "vitest";

import { BarrierSection } from "../../../src/components/collision-page/barrier-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("BarrierSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(collisionPage, page => page.barrierSection, BarrierSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.type, TR310ValueListId.barrierType],
                [section.intersectionType, TR310ValueListId.intersectionType]
            ]
        });
    });
});
