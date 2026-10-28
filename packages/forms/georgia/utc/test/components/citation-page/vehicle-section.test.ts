import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { VehicleSection } from "../../../src/components/citation-page/vehicle-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("VehicleSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(citationPage, page => page.vehicleSection, VehicleSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.make, ValueListId.vehicleMake],
                [section.model, ValueListId.vehicleModel],
                [section.registrationState, ValueListId.state]
            ]
        });
    });
});
