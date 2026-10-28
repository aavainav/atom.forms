import { describe, it } from "vitest";

import { VehicleSection } from "../../../src/components/complaint-page/vehicle-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("VehicleSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.vehicleSection, VehicleSection));
    });
});
