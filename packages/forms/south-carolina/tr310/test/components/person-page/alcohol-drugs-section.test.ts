import { describe, it } from "vitest";

import { AlcoholDrugsSection } from "../../../src/components/person-page/alcohol-drugs-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("AlcoholDrugsSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(personPage, page => page.alcoholDrugsSection, AlcoholDrugsSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.suspectedUse, TR310ValueListId.suspectedSubstanceUse],
                [section.alcoholTestStatus, TR310ValueListId.testStatus],
                [section.alcoholTestType, TR310ValueListId.alcoholTestType],
                [section.drugTestStatus, TR310ValueListId.testStatus],
                [section.drugTestType, TR310ValueListId.drugTestType],
                [section.drugTestResult, TR310ValueListId.drugTestResult]
            ]
        });
    });
});
