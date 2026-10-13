import { describe, it } from "vitest";

import { RoadwaySection } from "../../../src/components/unit-page/roadway-section";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("RoadwaySection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(unitPage, page => page.roadwaySection, RoadwaySection));
    });
});
