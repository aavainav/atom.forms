import { describe, expect, it } from "vitest";

import { PrimaryReasonSection } from "../../../src/components/record-page/primary-reason-section";
import { expectEveryBoxWritesItsField, mountSection, recordPage } from "../../fixtures/section";

const mount = () => mountSection(recordPage, page => page.primaryReasonSection, PrimaryReasonSection);

describe("PrimaryReasonSection", () => {
    it("draws a box for each of its fields, each writing to its own field, the reasons answering one question", async () => {
        const mounted = await mount();
        const { otherSpecify } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { oneOf: [mounted.fields.filter(field => field !== otherSpecify)] });
    });

    it("selects only the reason that is clicked", async () => {
        const mounted = await mount();
        const { bolo, other } = mounted.section();

        await mounted.enter(other);
        await mounted.enter(bolo);

        expect([mounted.value(bolo), mounted.value(other)]).toEqual([true, false]);
    });

    it("keeps the other box shut until other is chosen, then writes it back", async () => {
        const mounted = await mount();
        const { other, otherSpecify } = mounted.section();

        expect(mounted.box(otherSpecify)).toHaveProperty("disabled", true);

        await mounted.enter(other);
        await mounted.type(otherSpecify, "Welfare check");

        // in capitals, as every text box keeps what is typed
        expect(mounted.value(otherSpecify)).toBe("WELFARE CHECK");
    });
});
