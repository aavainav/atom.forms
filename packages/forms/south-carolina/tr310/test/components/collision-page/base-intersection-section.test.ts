import { describe, it } from "vitest";

import { BaseIntersectionSection } from "../../../src/components/collision-page/base-intersection-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("BaseIntersectionSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.baseIntersectionSection, BaseIntersectionSection));
    });
});
