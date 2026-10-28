import { describe, expect, it } from "vitest";

import TrialCourtInformationSection from "../../../src/components/trial-page/court-information-section";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

const mount = () => mountSection(trialPage, page => page.courtInformationSection, TrialCourtInformationSection);

describe("TrialCourtInformationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mount());
    });

    it("heads the block as the court's information", async () => {
        const { container } = await mount();

        expect(container.textContent).toContain("COURT INFORMATION");
    });

    /** Same as Original records the answer only; it does not fill in the charge. */
    it("writes Same as Original back to its own field and nothing else", async () => {
        const mounted = await mount();
        const { sameAsOriginal } = mounted.section();
        const others = mounted.fields.filter(field => field !== sameAsOriginal);
        const before = others.map(field => mounted.value(field));

        await mounted.enter(sameAsOriginal);

        expect(mounted.value(sameAsOriginal)).toBe(true);
        expect(others.map(field => mounted.value(field))).toEqual(before);
    });

    it("writes the conviction's points back as a number", async () => {
        const mounted = await mount();
        const { scPoints } = mounted.section();

        await mounted.type(scPoints, "3");

        expect(mounted.value(scPoints)).toBe(3);
    });
});
