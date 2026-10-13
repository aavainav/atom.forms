import { describe, it } from "vitest";

import { ViolationsSection } from "../../../src/components/unit-page/violations-section";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("ViolationsSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(unitPage, page => page.violationsSection, ViolationsSection));
    });
});
