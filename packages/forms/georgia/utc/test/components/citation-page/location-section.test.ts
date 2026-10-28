import { describe, it } from "vitest";

import { LocationSection } from "../../../src/components/citation-page/location-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("LocationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(citationPage, page => page.locationSection, LocationSection));
    });
});
