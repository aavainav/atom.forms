import { describe, it } from "vitest";

import { InsuranceSection } from "../../../src/components/unit-page/insurance-section";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("InsuranceSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(unitPage, page => page.insuranceSection, InsuranceSection));
    });
});
