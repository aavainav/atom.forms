import { describe, it } from "vitest";

import { RegisteredOwnerSection } from "../../../src/components/detail-page/registered-owner-section";
import { detailPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("RegisteredOwnerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(detailPage, page => page.registeredOwnerSection, RegisteredOwnerSection));
    });
});
