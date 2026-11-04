import { describe, expect, it } from "vitest";

import { ReasonSection } from "../../../src/components/warning-page/reason-section";
import { expectEveryBoxWritesItsField, mountSection, warningPage } from "../../fixtures/section";

const mount = () => mountSection(warningPage, page => page.reasonSection, ReasonSection);

describe("ReasonSection", () => {
    /** Other is ticked before its text, as the fields are declared, which opens the text. */
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mount());
    });

    it("lets more than one reason be checked", async () => {
        const mounted = await mount();
        const { equipment, speeding } = mounted.section();

        await mounted.enter(speeding);
        await mounted.enter(equipment);

        expect([mounted.value(speeding), mounted.value(equipment)]).toEqual([true, true]);
    });

    it("keeps the other reason's text shut until Other is checked", async () => {
        const mounted = await mount();
        const { other, otherSpecify } = mounted.section();

        expect(mounted.box(otherSpecify)).toHaveProperty("disabled", true);

        await mounted.enter(other);

        expect(mounted.box(otherSpecify)).toHaveProperty("disabled", false);
    });
});
