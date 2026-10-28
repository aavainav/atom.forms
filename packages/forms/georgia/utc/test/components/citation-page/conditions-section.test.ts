import { describe, expect, it } from "vitest";

import { ConditionsSection } from "../../../src/components/citation-page/conditions-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

const mount = () => mountSection(citationPage, page => page.conditionsSection, ConditionsSection);

describe("ConditionsSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const { lighting, road, surface, traffic, weather } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { oneOf: [lighting, road, surface, traffic, weather] });
    });

    /** The paper answers each of these with one tick, so ticking another box of the set clears the first. */
    it("keeps one box ticked in each set it prints", async () => {
        const mounted = await mount();

        for (const set of [mounted.section().lighting, mounted.section().road, mounted.section().surface, mounted.section().traffic, mounted.section().weather]) {
            await mounted.enter(set[0]);
            await mounted.enter(set[1]);

            expect(set.map(field => mounted.value(field))).toEqual(set.map((_, index) => index === 1));
        }
    });
});
