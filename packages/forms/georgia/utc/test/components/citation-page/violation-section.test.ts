import { describe, expect, it } from "vitest";

import { ViolationSection } from "../../../src/components/citation-page/violation-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

const mount = () => mountSection(citationPage, page => page.violationSection, ViolationSection);

describe("ViolationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const { clockedBy, speedDetection } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { oneOf: [clockedBy, speedDetection] });
    });

    /** The paper answers each of these with one tick, so ticking another box of the set clears the first. */
    it("keeps one box ticked in each set it prints", async () => {
        const mounted = await mount();

        for (const set of [mounted.section().clockedBy, mounted.section().speedDetection]) {
            await mounted.enter(set[0]);
            await mounted.enter(set[1]);

            expect(set.map(field => mounted.value(field))).toEqual(set.map((_, index) => index === 1));
        }
    });
});
