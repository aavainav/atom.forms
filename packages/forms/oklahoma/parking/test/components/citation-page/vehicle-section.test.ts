import { describe, it } from "vitest";

import { VehicleSection } from "../../../src/components/citation-page/vehicle-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("VehicleSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(citationPage, page => page.vehicleSection, VehicleSection));
    });
});
