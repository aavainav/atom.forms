import { describe, it } from "vitest";

import { RouteSection } from "../../../src/components/collision-page/route-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("RouteSection", () => {
    /** The railroad, lanes, offset and direction are drawn by the route details part. */
    it("draws a box for the route's category and location, each writing to its own field", async () => {
        const mounted = await mountSection(collisionPage, page => page.routeSection, RouteSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { only: [section.category, section.auxiliary, section.routeNumber, section.routeName] });
    });
});
