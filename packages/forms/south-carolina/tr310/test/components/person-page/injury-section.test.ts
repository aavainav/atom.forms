import { describe, it } from "vitest";

import { InjurySection } from "../../../src/components/person-page/injury-section";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("InjurySection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(personPage, page => page.injurySection, InjurySection));
    });
});
