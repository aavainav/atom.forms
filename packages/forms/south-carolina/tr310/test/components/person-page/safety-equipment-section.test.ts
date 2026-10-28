import { describe, it } from "vitest";

import { SafetyEquipmentSection } from "../../../src/components/person-page/safety-equipment-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("SafetyEquipmentSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(personPage, page => page.safetyEquipmentSection, SafetyEquipmentSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.helmetUse, TR310ValueListId.safetyEquipmentUse],
                [section.protectivePadsUse, TR310ValueListId.safetyEquipmentUse],
                [section.otherProtectiveUse, TR310ValueListId.safetyEquipmentUse],
                [section.reflectiveClothingUse, TR310ValueListId.safetyEquipmentUse],
                [section.lightingUse, TR310ValueListId.safetyEquipmentUse],
                [section.otherPreventativeUse, TR310ValueListId.safetyEquipmentUse]
            ]
        });
    });
});
