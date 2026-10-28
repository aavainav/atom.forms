import { describe, it } from "vitest";

import { LicenseSection } from "../../../src/components/complaint-page/license-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("LicenseSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.licenseSection, LicenseSection));
    });
});
