import { describe, it } from "vitest";

import { PersonOfficerSection } from "../../../src/components/person-page/person-officer-section";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("PersonOfficerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(personPage, page => page.personOfficerSection, PersonOfficerSection));
    });
});
