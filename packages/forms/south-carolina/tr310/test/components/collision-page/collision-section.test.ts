import { describe, it } from "vitest";

import { CollisionSection } from "../../../src/components/collision-page/collision-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CollisionSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.collisionSection, CollisionSection));
    });
});
