import { describe, it } from "vitest";

import { AlcoholDrugsSection } from "../../../src/components/person-page/alcohol-drugs-section";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("AlcoholDrugsSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(personPage, page => page.alcoholDrugsSection, AlcoholDrugsSection));
    });
});
