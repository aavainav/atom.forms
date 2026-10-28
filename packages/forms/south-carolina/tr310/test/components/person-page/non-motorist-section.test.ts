import { describe, it } from "vitest";

import { NonMotoristSection } from "../../../src/components/person-page/non-motorist-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("NonMotoristSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(personPage, page => page.nonMotoristSection, NonMotoristSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.unitType, TR310ValueListId.nonMotoristUnitType],
                [section.distraction, TR310ValueListId.nonMotoristDistraction]
            ]
        });
    });
});
