import { describe, it } from "vitest";

import { StopSection } from "../../../src/components/warning-page/stop-section";
import { expectEveryBoxWritesItsField, mountSection, warningPage } from "../../fixtures/section";

describe("StopSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(warningPage, page => page.stopSection, StopSection));
    });
});
