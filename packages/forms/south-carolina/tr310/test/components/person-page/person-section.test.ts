import { describe, it } from "vitest";

import { PersonSection } from "../../../src/components/person-page/person-section";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("PersonSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(personPage, page => page.personSection, PersonSection));
    });
});
