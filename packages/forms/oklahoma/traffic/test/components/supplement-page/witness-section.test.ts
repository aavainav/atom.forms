import { describe, it } from "vitest";

import { WitnessSection } from "../../../src/components/supplement-page/witness-section";
import { expectEveryBoxWritesItsField, mountSection, supplementPage } from "../../fixtures/section";

describe("WitnessSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(supplementPage, page => page.witnessSection, WitnessSection));
    });
});
