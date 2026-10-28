import { describe, it } from "vitest";

import { SwornSection } from "../../../src/components/complaint-page/sworn-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("SwornSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.swornSection, SwornSection));
    });
});
