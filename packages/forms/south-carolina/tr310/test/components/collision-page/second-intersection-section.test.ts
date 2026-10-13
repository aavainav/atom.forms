import { describe, it } from "vitest";

import { SecondIntersectionSection } from "../../../src/components/collision-page/second-intersection-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("SecondIntersectionSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.secondIntersectionSection, SecondIntersectionSection));
    });
});
