import { describe, it } from "vitest";

import { WarrantSection } from "../../../src/components/warrant-page/warrant-section";
import { expectEveryBoxWritesItsField, mountSection, warrantPage } from "../../fixtures/section";

describe("WarrantSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(warrantPage, page => page.warrantSection, WarrantSection));
    });
});
