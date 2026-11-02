import { describe, expect, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import CourtSection from "../../../src/components/front-page/court-section";
import { expectEveryBoxWritesItsField, frontPage, mountSection } from "../../fixtures/section";

const mount = () => mountSection(frontPage, page => page.courtSection, CourtSection);

describe("CourtSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();

        await expectEveryBoxWritesItsField(mounted, { lists: [[mounted.section().state, ValueListId.state]] });
    });

    it("fills the date of trial as mm/dd/yyyy as it is typed", async () => {
        const mounted = await mount();
        const { dateOfTrial } = mounted.section();

        await mounted.type(dateOfTrial, "11152026");

        expect(mounted.value(dateOfTrial)).toBe("11/15/2026");
    });

    it("takes a time of trial as four digits, refusing a fifth", async () => {
        const mounted = await mount();
        const { timeOfTrial } = mounted.section();

        await mounted.type(timeOfTrial, "0900");
        await mounted.type(timeOfTrial, "09001");

        expect(mounted.box(timeOfTrial)).toHaveProperty("value", "0900");
        expect(mounted.value(timeOfTrial)).toBe("0900");
    });
});
