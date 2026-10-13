import { describe, it } from "vitest";

import { RouteSection } from "../../../src/components/collision-page/route-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("RouteSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.routeSection, RouteSection));
    });
});
