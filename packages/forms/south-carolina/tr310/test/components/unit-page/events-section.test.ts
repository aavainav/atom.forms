import { describe, it } from "vitest";

import { EventsSection } from "../../../src/components/unit-page/events-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("EventsSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(unitPage, page => page.eventsSection, EventsSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.mostHarmful, TR310ValueListId.sequenceOfEvents],
                [section.sequenceFirst, TR310ValueListId.sequenceOfEvents],
                [section.sequenceSecond, TR310ValueListId.sequenceOfEvents],
                [section.sequenceThird, TR310ValueListId.sequenceOfEvents],
                [section.sequenceFourth, TR310ValueListId.sequenceOfEvents]
            ]
        });
    });
});
