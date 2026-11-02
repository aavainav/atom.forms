import { describe, it } from "vitest";

import ViolationLocationSection from "../../../src/components/front-page/violation-location-section";
import { S438ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, frontPage, mountSection } from "../../fixtures/section";

describe("ViolationLocationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(frontPage, page => page.violationLocationSection, ViolationLocationSection);

        await expectEveryBoxWritesItsField(mounted, { lists: [[mounted.section().violationLocationCounty, S438ValueListId.county]] });
    });
});
