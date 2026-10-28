import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { PersonSection } from "../../../src/components/record-page/person-section";
import { expectEveryBoxWritesItsField, mountSection, recordPage } from "../../fixtures/section";

describe("PersonSection", () => {
    it("draws the name, licensed state and license number, each writing to its own field, and leaves race, gender, birth date and position to their own sections", async () => {
        const mounted = await mountSection(recordPage, page => page.personSection, PersonSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            drawnElsewhere: [section.race, section.gender, section.dateOfBirth, section.latitude, section.longitude],
            lists: [[section.licensedState, ValueListId.state]]
        });
    });
});
