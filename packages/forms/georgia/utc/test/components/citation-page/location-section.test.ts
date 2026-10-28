import { describe, it } from "vitest";

import { LocationSection } from "../../../src/components/citation-page/location-section";
import { GAUTCValueListId } from "../../../src/value-lists";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("LocationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(citationPage, page => page.locationSection, LocationSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.county, GAUTCValueListId.county]
            ]
        });
    });
});
