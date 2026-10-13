import { describe, it } from "vitest";

import { NonMotoristSection } from "../../../src/components/person-page/non-motorist-section";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("NonMotoristSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(personPage, page => page.nonMotoristSection, NonMotoristSection));
    });
});
