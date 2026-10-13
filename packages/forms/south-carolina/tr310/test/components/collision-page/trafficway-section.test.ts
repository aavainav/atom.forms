import { describe, it } from "vitest";

import { TrafficwaySection } from "../../../src/components/collision-page/trafficway-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("TrafficwaySection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.trafficwaySection, TrafficwaySection));
    });
});
