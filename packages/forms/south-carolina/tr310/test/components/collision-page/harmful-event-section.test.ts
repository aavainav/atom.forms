import { describe, it } from "vitest";

import { HarmfulEventSection } from "../../../src/components/collision-page/harmful-event-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("HarmfulEventSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(collisionPage, page => page.harmfulEventSection, HarmfulEventSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.first, TR310ValueListId.firstHarmfulEvent],
                [section.location, TR310ValueListId.firstHarmfulEventLocation]
            ]
        });
    });
});
