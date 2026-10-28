import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { DriverLicenseSection } from "../../../src/components/person-page/driver-license-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("DriverLicenseSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(personPage, page => page.driverLicenseSection, DriverLicenseSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.state, ValueListId.state],
                [section.jurisdiction, TR310ValueListId.licenseJurisdiction]
            ]
        });
    });
});
