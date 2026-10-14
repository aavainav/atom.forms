import { describe, expect, it } from "vitest";

import { AdditionalPassengersSection } from "../../../src/components/narrative-page/additional-passengers-section";
import { expectEveryBoxWritesItsField, mountRows, narrativePage } from "../../fixtures/section";

const mount = () => mountRows(narrativePage, page => page.additionalPassengersSection, AdditionalPassengersSection);

describe("AdditionalPassengersSection", () => {
    it("draws the form's four additional passenger rows under its title", async () => {
        const { container, rows } = await mount();

        expect(container.textContent).toContain("ADDITIONAL PASSENGERS");
        expect(rows).toHaveLength(4);
    });

    /** An additional passenger rides in no unit the report can tell, so the officer types its Unit #; the form still numbers the person. */
    it("draws every box in a row, each writing to its own field, with only the Person # closed", async () => {
        const [row] = (await mount()).rows;

        await expectEveryBoxWritesItsField(row, { closed: [row.section().personNumber] });
    });

    it("writes each row's boxes to that row and no other", async () => {
        const { rows } = await mount();
        const { lastName } = rows[0].section();

        for (const [index, row] of rows.entries()) {
            await row.enter(lastName);

            expect(rows.map(other => other.value(lastName) !== "")).toEqual(rows.map((_, other) => other <= index));
        }
    });
});
