import { describe, expect, it } from "vitest";

import { NatureOfContactSection } from "../../../src/components/record-page/nature-of-contact-section";
import { expectEveryBoxWritesItsField, mountSection, recordPage } from "../../fixtures/section";

const mount = () => mountSection(recordPage, page => page.natureOfContactSection, NatureOfContactSection);

describe("NatureOfContactSection", () => {
    it("draws a box for each of its fields, each writing to its own field, the natures answering one question", async () => {
        const mounted = await mount();
        const { otherSpecify } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { oneOf: [mounted.fields.filter(field => field !== otherSpecify)] });
    });

    it("draws the natures as radios", async () => {
        const mounted = await mount();
        const { other, speeding } = mounted.section();

        expect(mounted.box(speeding)).toHaveProperty("type", "radio");
        expect(mounted.box(other)).toHaveProperty("type", "radio");
    });

    it("selects only the nature that is clicked", async () => {
        const mounted = await mount();
        const { other, speeding } = mounted.section();

        await mounted.enter(other);
        await mounted.enter(speeding);

        expect([mounted.value(speeding), mounted.value(other)]).toEqual([true, false]);
    });

    it("keeps the other box shut until other is chosen, and opens it once it is", async () => {
        const mounted = await mount();
        const { other, otherSpecify } = mounted.section();

        expect(mounted.box(otherSpecify)).toHaveProperty("disabled", true);

        await mounted.enter(other);

        expect(mounted.box(otherSpecify)).toHaveProperty("disabled", false);
    });
});
