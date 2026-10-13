import { describe, it } from "vitest";

import { HarmfulEventSection } from "../../../src/components/collision-page/harmful-event-section";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("HarmfulEventSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(collisionPage, page => page.harmfulEventSection, HarmfulEventSection));
    });
});
