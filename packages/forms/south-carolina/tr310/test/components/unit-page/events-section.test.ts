import { describe, it } from "vitest";

import { EventsSection } from "../../../src/components/unit-page/events-section";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("EventsSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(unitPage, page => page.eventsSection, EventsSection));
    });
});
