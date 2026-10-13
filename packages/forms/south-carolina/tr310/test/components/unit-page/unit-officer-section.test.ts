import { describe, it } from "vitest";

import { UnitOfficerSection } from "../../../src/components/unit-page/unit-officer-section";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("UnitOfficerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(unitPage, page => page.unitOfficerSection, UnitOfficerSection));
    });
});
