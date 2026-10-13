import { describe, it } from "vitest";

import { BarrierSection } from "../../../src/components/collision-page/barrier-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("BarrierSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.barrierSection, BarrierSection));
    });
});
