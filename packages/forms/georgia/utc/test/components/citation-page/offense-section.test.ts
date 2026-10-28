import { describe, expect, it } from "vitest";

import { OffenseSection } from "../../../src/components/citation-page/offense-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

const mount = () => mountSection(citationPage, page => page.offenseSection, OffenseSection);

describe("OffenseSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const { authority, companionCase } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { oneOf: [authority, companionCase] });
    });

    /** The paper answers each of these with one tick, so ticking another box of the set clears the first. */
    it("keeps one box ticked in each set it prints", async () => {
        const mounted = await mount();

        for (const set of [mounted.section().authority, mounted.section().companionCase]) {
            await mounted.enter(set[0]);
            await mounted.enter(set[1]);

            expect(set.map(field => mounted.value(field))).toEqual(set.map((_, index) => index === 1));
        }
    });
});
