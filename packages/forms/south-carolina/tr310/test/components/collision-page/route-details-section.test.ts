import { describe, it } from "vitest";

import { RouteDetailsSection } from "../../../src/components/collision-page/route-details-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("RouteDetailsSection", () => {
    it("draws a box for the railroad, lanes, offset and direction, each writing to its own field", async () => {
        const mounted = await mountSection(collisionPage, page => page.routeSection, RouteDetailsSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            only: [section.railroadId, section.laneNumber, section.laneCount, section.distanceOffsetMiles, section.distanceOffsetFeet, section.direction]
        });
    });
});
