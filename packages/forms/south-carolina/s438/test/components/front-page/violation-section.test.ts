import { describe, expect, it } from "vitest";

import ViolationSection from "../../../src/components/front-page/violation-section";
import { expectEveryBoxWritesItsField, frontPage, mountSection } from "../../fixtures/section";

const mount = () => mountSection(frontPage, page => page.violationSection, ViolationSection);

describe("ViolationSection", () => {
    /** The form stamps the date of violation and closes its box. */
    it("draws a box for each of its fields, each writing to its own field, but not the court appearance answer, which is not wired up yet", async () => {
        const mounted = await mount();
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            closed: [section.dateOfViolation],
            notDrawn: [section.courtAppearanceRequiredYes, section.courtAppearanceRequiredNo]
        });
    });

    it("writes the speeds back as numbers", async () => {
        const mounted = await mount();
        const { speed, speedLimit } = mounted.section();

        await mounted.type(speed, "70");
        await mounted.type(speedLimit, "55");

        expect([mounted.value(speed), mounted.value(speedLimit)]).toEqual([70, 55]);
    });
});
