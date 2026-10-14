import { describe, it } from "vitest";

import { HeaderSection } from "../../../src/components/citation-page/header-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("HeaderSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(citationPage, page => page.headerSection, HeaderSection));
    });
});
