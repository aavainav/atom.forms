import { describe, expect, it } from "vitest";

import { ViolationsSection } from "../../../src/components/unit-page/violations-section";
import { expectEveryBoxWritesItsField, mountRows, unitPage } from "../../fixtures/section";

const mount = () => mountRows(unitPage, page => page.violationsSection, ViolationsSection);

describe("ViolationsSection", () => {
    it("draws the unit's two violation rows under its title", async () => {
        const { container, rows } = await mount();

        expect(container.textContent).toContain("VIOLATIONS");
        expect(rows).toHaveLength(2);
    });

    /** The wizard shows one charge at a time, by the marks. */
    it("marks each row for the wizard layout", async () => {
        const { container } = await mount();

        expect(Array.from(container.querySelectorAll(".f-section-row"), row => row.getAttribute("data-row-index"))).toEqual(["0", "1"]);
    });

    it("draws every box in a row, each writing to its own field", async () => {
        const [row] = (await mount()).rows;

        await expectEveryBoxWritesItsField(row);
    });

    it("writes each row's boxes to that row and no other", async () => {
        const { rows } = await mount();
        const { statute } = rows[0].section();

        for (const [index, row] of rows.entries()) {
            await row.enter(statute);

            expect(rows.map(other => other.value(statute) !== "")).toEqual(rows.map((_, other) => other <= index));
        }
    });
});
