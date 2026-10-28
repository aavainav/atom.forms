import { describe, it } from "vitest";

import ViolationLocationSection from "../../../src/components/front-page/violation-location-section";
import { expectEveryBoxWritesItsField, frontPage, mountSection } from "../../fixtures/section";

describe("ViolationLocationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(frontPage, page => page.violationLocationSection, ViolationLocationSection));
    });
});
