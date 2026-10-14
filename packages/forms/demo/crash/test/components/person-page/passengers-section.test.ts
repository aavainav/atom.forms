import { describe, expect, it } from "vitest";

import { PassengersSection } from "../../../src/components/person-page/passengers-section";
import { expectEveryBoxWritesItsField, mountRows, personPage } from "../../fixtures/section";

const mount = () => mountRows(personPage, page => page.passengersSection, PassengersSection);

describe("PassengersSection", () => {
    it("draws the page's three passenger rows under its title", async () => {
        const { container, rows } = await mount();

        expect(container.textContent).toContain("PASSENGERS");
        expect(rows).toHaveLength(3);
    });

    /** The form numbers a filled row, in the person page's unit. */
    it("draws every box in a row, each writing to its own field, the numbers closed", async () => {
        const [row] = (await mount()).rows;
        const { personNumber, unitNumber } = row.section();

        await expectEveryBoxWritesItsField(row, { closed: [personNumber, unitNumber] });
    });

    it("writes each row's boxes to that row and no other", async () => {
        const { rows } = await mount();
        const { lastName } = rows[0].section();

        for (const [index, row] of rows.entries()) {
            await row.enter(lastName);

            expect(rows.map(other => other.value(lastName) !== "")).toEqual(rows.map((_, other) => other <= index));
        }
    });

    it("numbers a row once someone is written into it", async () => {
        const [row] = (await mount()).rows;
        const { lastName, personNumber, unitNumber } = row.section();

        await row.enter(lastName);

        expect([row.value(personNumber), row.value(unitNumber)]).toEqual(["2", "1"]);
    });
});
