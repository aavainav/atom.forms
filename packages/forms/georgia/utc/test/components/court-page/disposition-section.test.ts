import { describe, expect, it } from "vitest";

import { DispositionSection } from "../../../src/components/court-page/disposition-section";
import { courtPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

const mount = () => mountSection(courtPage, page => page.dispositionSection, DispositionSection);

describe("DispositionSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const { otherAction, pleads, trial } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { oneOf: [otherAction, pleads, trial] });
    });

    /** The paper answers each of these with one tick, so ticking another box of the set clears the first. */
    it("keeps one box ticked in each set it prints", async () => {
        const mounted = await mount();

        for (const set of [mounted.section().otherAction, mounted.section().pleads, mounted.section().trial]) {
            await mounted.enter(set[0]);
            await mounted.enter(set[1]);

            expect(set.map(field => mounted.value(field))).toEqual(set.map((_, index) => index === 1));
        }
    });
});
