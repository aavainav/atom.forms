import { describe, it } from "vitest";

import { ConditionsSection } from "../../../src/components/collision-page/conditions-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("ConditionsSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.conditionsSection, ConditionsSection));
    });
});
