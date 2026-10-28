import { describe, expect, it } from "vitest";

import TrialViolationSection from "../../../src/components/trial-page/violation-section";
import { expectEveryBoxWritesItsField, mountSection, trialPage } from "../../fixtures/section";

const mount = () => mountSection(trialPage, page => page.violationSection, TrialViolationSection);

describe("TrialViolationSection", () => {
    /** The form stamps the date of violation and closes its box. */
    it("draws a box for each of its fields, the court appearance answer included, each writing to its own field", async () => {
        const mounted = await mount();
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            closed: [section.dateOfViolation],
            oneOf: [[section.courtAppearanceRequiredYes, section.courtAppearanceRequiredNo]]
        });
    });

    it("writes the points back as a number", async () => {
        const mounted = await mount();
        const { scPoints } = mounted.section();

        await mounted.type(scPoints, "3");

        expect(mounted.value(scPoints)).toBe(3);
    });

    it("draws the court appearance answers as radios", async () => {
        const mounted = await mount();
        const { courtAppearanceRequiredNo, courtAppearanceRequiredYes } = mounted.section();

        expect(mounted.box(courtAppearanceRequiredYes)).toHaveProperty("type", "radio");
        expect(mounted.box(courtAppearanceRequiredNo)).toHaveProperty("type", "radio");
    });

    it("answers the court appearance with the box picked, clearing the other", async () => {
        const mounted = await mount();
        const { courtAppearanceRequiredNo, courtAppearanceRequiredYes } = mounted.section();

        await mounted.enter(courtAppearanceRequiredYes);
        await mounted.enter(courtAppearanceRequiredNo);

        expect([mounted.value(courtAppearanceRequiredYes), mounted.value(courtAppearanceRequiredNo)]).toEqual([false, true]);
    });
});
