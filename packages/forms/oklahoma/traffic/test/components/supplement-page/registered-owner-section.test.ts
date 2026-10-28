import { describe, it } from "vitest";

import { RegisteredOwnerSection } from "../../../src/components/supplement-page/registered-owner-section";
import { expectEveryBoxWritesItsField, mountSection, supplementPage } from "../../fixtures/section";

describe("RegisteredOwnerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(supplementPage, page => page.registeredOwnerSection, RegisteredOwnerSection));
    });
});
