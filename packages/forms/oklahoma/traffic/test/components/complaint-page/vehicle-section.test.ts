import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { VehicleSection } from "../../../src/components/complaint-page/vehicle-section";
import { OKTrafficValueListId } from "../../../src/value-lists";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("VehicleSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(complaintPage, page => page.vehicleSection, VehicleSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.make, ValueListId.vehicleMake],
                [section.model, ValueListId.vehicleModel],
                [section.tagState, ValueListId.state],
                [section.commercialVehicle, OKTrafficValueListId.yesNo],
                [section.hazardousMaterials, OKTrafficValueListId.yesNo]
            ]
        });
    });
});
