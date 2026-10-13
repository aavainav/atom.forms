import { describe, it } from "vitest";

import { DriverLicenseSection } from "../../../src/components/person-page/driver-license-section";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("DriverLicenseSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(personPage, page => page.driverLicenseSection, DriverLicenseSection));
    });
});
