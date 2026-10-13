import { describe, it } from "vitest";

import { JunctionSection } from "../../../src/components/collision-page/junction-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("JunctionSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.junctionSection, JunctionSection));
    });
});
