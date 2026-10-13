import { describe, it } from "vitest";

import { TravelSection } from "../../../src/components/unit-page/travel-section";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("TravelSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(unitPage, page => page.travelSection, TravelSection));
    });
});
