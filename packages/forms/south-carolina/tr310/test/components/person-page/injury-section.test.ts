import { describe, it } from "vitest";

import { InjurySection } from "../../../src/components/person-page/injury-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("InjurySection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(personPage, page => page.injurySection, InjurySection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.status, TR310ValueListId.injuryStatus],
                [section.contributingActionFirst, TR310ValueListId.contributingAction],
                [section.contributingActionSecond, TR310ValueListId.contributingAction],
                [section.actionPriorToImpact, TR310ValueListId.actionPriorToImpact]
            ]
        });
    });
});
