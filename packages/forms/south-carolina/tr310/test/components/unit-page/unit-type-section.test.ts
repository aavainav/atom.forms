import { describe, it } from "vitest";

import { UnitTypeSection } from "../../../src/components/unit-page/unit-type-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("UnitTypeSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(unitPage, page => page.unitTypeSection, UnitTypeSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.unit, TR310ValueListId.unitType],
                [section.emergencyVehicleUse, TR310ValueListId.emergencyVehicleUse],
                [section.specialFunction, TR310ValueListId.specialFunction]
            ]
        });
    });
});
