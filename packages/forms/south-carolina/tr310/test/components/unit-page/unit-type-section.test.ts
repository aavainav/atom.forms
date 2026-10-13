import { describe, it } from "vitest";

import { UnitTypeSection } from "../../../src/components/unit-page/unit-type-section";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("UnitTypeSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(unitPage, page => page.unitTypeSection, UnitTypeSection));
    });
});
