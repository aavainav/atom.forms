import { describe, it } from "vitest";

import { SafetyEquipmentSection } from "../../../src/components/person-page/safety-equipment-section";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("SafetyEquipmentSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(personPage, page => page.safetyEquipmentSection, SafetyEquipmentSection));
    });
});
