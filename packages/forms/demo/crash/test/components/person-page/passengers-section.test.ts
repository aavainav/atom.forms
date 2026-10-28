import { describe, expect, it } from "vitest";

import { PassengersSection } from "../../../src/components/person-page/passengers-section";
import { DemoCrashValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountRows, personPage } from "../../fixtures/section";

const mount = () => mountRows(personPage, page => page.passengersSection, PassengersSection);

describe("PassengersSection", () => {
    it("draws the page's three passenger rows under its title", async () => {
        const { container, rows } = await mount();

        expect(container.textContent).toContain("PASSENGERS");
        expect(rows).toHaveLength(3);
    });

    /** The wizard shows one passenger at a time, by the marks; the numbers the form gives need no filling there. */
    it("marks each row for the wizard layout, its closed numbers shown only on paper", async () => {
        const { container, rows } = await mount();
        const marked = Array.from(container.querySelectorAll(".f-section-row"));
        const { personNumber, unitNumber } = rows[0].section();

        expect(marked.map(row => row.getAttribute("data-row-index"))).toEqual(["0", "1", "2"]);
        expect([personNumber, unitNumber].map(field => rows[0].box(field)!.closest(".f-show-in--paper"))).not.toContain(null);
        expect(rows[0].box(rows[0].section().lastName)!.closest(".f-show-in--paper")).toBeNull();
    });

    /** The form numbers a filled row, in the person page's unit. */
    it("draws every box in a row, each writing to its own field, the numbers closed", async () => {
        const [row] = (await mount()).rows;
        const { injuryStatus, personNumber, unitNumber } = row.section();

        await expectEveryBoxWritesItsField(row, { closed: [personNumber, unitNumber], lists: [[injuryStatus, DemoCrashValueListId.injuryStatus]] });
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
