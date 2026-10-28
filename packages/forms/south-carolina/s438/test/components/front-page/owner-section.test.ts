import { describe, it } from "vitest";

import OwnerSection from "../../../src/components/front-page/owner-section";
import { expectEveryBoxWritesItsField, frontPage, mountSection } from "../../fixtures/section";

describe("OwnerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(frontPage, page => page.ownerSection, OwnerSection));
    });
});
