import { describe, it } from "vitest";

import { HeaderSection } from "../../../src/components/collision-page/header-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("HeaderSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.headerSection, HeaderSection));
    });
});
