import { describe, expect, it } from "vitest";

import { HeaderSection } from "../../../src/components/citation-page/header-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

const mount = () => mountSection(citationPage, page => page.headerSection, HeaderSection);

describe("HeaderSection", () => {

    /** The form stamps the date it was written and closes those boxes; the time stays the officer's. */
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const { day, meridiem, month, year } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { closed: [month, day, year], oneOf: [meridiem] });
    });

    /** The paper answers each of these with one tick, so ticking another box of the set clears the first. */
    it("keeps one box ticked in each set it prints", async () => {
        const mounted = await mount();

        for (const set of [mounted.section().meridiem]) {
            await mounted.enter(set[0]);
            await mounted.enter(set[1]);

            expect(set.map(field => mounted.value(field))).toEqual(set.map((_, index) => index === 1));
        }
    });
});
