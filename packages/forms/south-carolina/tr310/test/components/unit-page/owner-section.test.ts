import { describe, it } from "vitest";

import { OwnerSection } from "../../../src/components/unit-page/owner-section";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("OwnerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(unitPage, page => page.ownerSection, OwnerSection));
    });
});
