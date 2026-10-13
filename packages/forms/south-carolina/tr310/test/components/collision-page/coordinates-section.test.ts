import { describe, it } from "vitest";

import { CoordinatesSection } from "../../../src/components/collision-page/coordinates-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CoordinatesSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.coordinatesSection, CoordinatesSection));
    });
});
