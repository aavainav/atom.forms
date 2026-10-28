import { describe, it } from "vitest";

import { StatusSection } from "../../../src/components/supplement-page/status-section";
import { expectEveryBoxWritesItsField, mountSection, supplementPage } from "../../fixtures/section";

describe("StatusSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(supplementPage, page => page.statusSection, StatusSection));
    });
});
