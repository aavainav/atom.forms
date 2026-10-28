import { describe, it } from "vitest";

import { TrafficwaySection } from "../../../src/components/collision-page/trafficway-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("TrafficwaySection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(collisionPage, page => page.trafficwaySection, TrafficwaySection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.direction, TR310ValueListId.trafficwayDirection],
                [section.divided, TR310ValueListId.trafficwayDivision]
            ]
        });
    });
});
