import { describe, it } from "vitest";

import { ConditionsSection } from "../../../src/components/collision-page/conditions-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("ConditionsSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(collisionPage, page => page.conditionsSection, ConditionsSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.light, TR310ValueListId.lightCondition],
                [section.weatherFirst, TR310ValueListId.weatherCondition],
                [section.weatherSecond, TR310ValueListId.weatherCondition],
                [section.roadSurface, TR310ValueListId.roadSurfaceCondition],
                [section.mannerOfCollision, TR310ValueListId.mannerOfCollision]
            ]
        });
    });
});
