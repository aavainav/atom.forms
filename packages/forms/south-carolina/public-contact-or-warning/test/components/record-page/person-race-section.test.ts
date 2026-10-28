import { describe, expect, it } from "vitest";

import { PersonRaceSection } from "../../../src/components/record-page/person-race-section";
import { PublicContactOrWarningValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, recordPage } from "../../fixtures/section";

const mount = () => mountSection(recordPage, page => page.personSection, PersonRaceSection);

describe("PersonRaceSection", () => {
    it("draws race, gender and the birth date, each writing to its own field, and leaves the rest of the person to its own sections", async () => {
        const mounted = await mount();
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            drawnElsewhere: [section.firstName, section.middleInitial, section.lastName, section.licensedState, section.driverLicenseNumber, section.latitude, section.longitude],
            lists: [[section.race, PublicContactOrWarningValueListId.raceEthnicity], [section.gender, PublicContactOrWarningValueListId.gender]]
        });
    });

    it("draws the birth date as a date box", async () => {
        const mounted = await mount();

        expect(mounted.box(mounted.section().dateOfBirth)).toHaveProperty("type", "date");
    });

    it("writes the birth date back to its own field", async () => {
        const mounted = await mount();
        const { dateOfBirth } = mounted.section();

        await mounted.type(dateOfBirth, "1980-04-12");

        expect(mounted.value(dateOfBirth)).toBe("1980-04-12");
    });
});
