import { describe, expect, it } from "vitest";

import { SummonsSection } from "../../../src/components/citation-page/summons-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

const mount = () => mountSection(citationPage, page => page.summonsSection, SummonsSection);

describe("SummonsSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const { disposition, licenseDisplayed, meridiem } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { oneOf: [disposition, licenseDisplayed, meridiem] });
    });

    /** The paper answers each of these with one tick, so ticking another box of the set clears the first. */
    it("keeps one box ticked in each set it prints", async () => {
        const mounted = await mount();

        for (const set of [mounted.section().disposition, mounted.section().licenseDisplayed, mounted.section().meridiem]) {
            await mounted.enter(set[0]);
            await mounted.enter(set[1]);

            expect(set.map(field => mounted.value(field))).toEqual(set.map((_, index) => index === 1));
        }
    });
});
