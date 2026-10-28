import { describe, it } from "vitest";

import { VehicleDetailSection } from "../../../src/components/detail-page/vehicle-detail-section";
import { detailPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("VehicleDetailSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(detailPage, page => page.vehicleDetailSection, VehicleDetailSection));
    });
});
