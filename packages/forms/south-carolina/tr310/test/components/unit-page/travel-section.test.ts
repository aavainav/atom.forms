import { describe, it } from "vitest";

import { TravelSection } from "../../../src/components/unit-page/travel-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("TravelSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(unitPage, page => page.travelSection, TravelSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.direction, TR310ValueListId.travelDirection],
                [section.speedRelated, TR310ValueListId.speedRelation]
            ]
        });
    });
});
