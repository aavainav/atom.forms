import { describe, it } from "vitest";

import { CollisionOfficerSection } from "../../../src/components/collision-page/collision-officer-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CollisionOfficerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.collisionOfficerSection, CollisionOfficerSection));
    });
});
