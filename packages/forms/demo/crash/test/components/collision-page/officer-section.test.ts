import { describe, it } from "vitest";

import { OfficerSection } from "../../../src/components/collision-page/officer-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("OfficerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.officerSection, OfficerSection));
    });
});
