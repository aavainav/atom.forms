import { describe, it } from "vitest";

import { JunctionSection } from "../../../src/components/collision-page/junction-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("JunctionSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(collisionPage, page => page.junctionSection, JunctionSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.relation, TR310ValueListId.relationToJunction],
                [section.contributingFactorFirst, TR310ValueListId.roadwayContributingFactor],
                [section.contributingFactorSecond, TR310ValueListId.roadwayContributingFactor],
                [section.schoolBusRelated, TR310ValueListId.schoolBusRelation]
            ]
        });
    });
});
