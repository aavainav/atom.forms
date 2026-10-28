import { describe, it } from "vitest";

import { LatitudeLongitudeSection } from "../../../src/components/record-page/latitude-longitude-section";
import { expectEveryBoxWritesItsField, mountSection, recordPage } from "../../fixtures/section";

describe("LatitudeLongitudeSection", () => {
    it("draws the latitude and longitude, each writing to its own field, and leaves the rest of the person to its own sections", async () => {
        const mounted = await mountSection(recordPage, page => page.personSection, LatitudeLongitudeSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            drawnElsewhere: [section.firstName, section.middleInitial, section.lastName, section.licensedState, section.driverLicenseNumber, section.race, section.gender, section.dateOfBirth]
        });
    });
});
