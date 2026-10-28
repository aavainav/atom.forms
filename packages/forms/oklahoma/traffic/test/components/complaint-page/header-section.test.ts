import { describe, it } from "vitest";

import { HeaderSection } from "../../../src/components/complaint-page/header-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("HeaderSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.headerSection, HeaderSection));
    });
});
