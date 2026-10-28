import { describe, it } from "vitest";

import { ConditionsSection } from "../../../src/components/collision-page/conditions-section";
import { DemoCrashValueListId } from "../../../src/value-lists";
import { collisionPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("ConditionsSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(collisionPage, page => page.conditionsSection, ConditionsSection);
        const { light, weather } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { lists: [[light, DemoCrashValueListId.lightCondition], [weather, DemoCrashValueListId.weatherCondition]] });
    });
});
