import { describe, expect, it } from "vitest";

import { StatusSection } from "../../../src/components/citation-page/status-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

const mount = () => mountSection(citationPage, page => page.statusSection, StatusSection);

describe("StatusSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const { accident, cdl, fatalities, injuries } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { oneOf: [accident, cdl, fatalities, injuries] });
    });

    /** The paper answers each of these with one tick, so ticking another box of the set clears the first. */
    it("keeps one box ticked in each set it prints", async () => {
        const mounted = await mount();

        for (const set of [mounted.section().accident, mounted.section().cdl, mounted.section().fatalities, mounted.section().injuries]) {
            await mounted.enter(set[0]);
            await mounted.enter(set[1]);

            expect(set.map(field => mounted.value(field))).toEqual(set.map((_, index) => index === 1));
        }
    });
});
