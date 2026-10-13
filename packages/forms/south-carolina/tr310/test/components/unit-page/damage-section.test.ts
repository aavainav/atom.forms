import { describe, it } from "vitest";

import { DamageSection } from "../../../src/components/unit-page/damage-section";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("DamageSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(unitPage, page => page.damageSection, DamageSection));
    });
});
