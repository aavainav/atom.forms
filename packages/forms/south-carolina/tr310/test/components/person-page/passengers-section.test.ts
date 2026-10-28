import { describe, expect, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { PassengersSection } from "../../../src/components/person-page/passengers-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountRows, personPage } from "../../fixtures/section";

const mount = () => mountRows(personPage, page => page.passengersSection, PassengersSection);

describe("PassengersSection", () => {
    it("draws the form's four passenger rows under its title", async () => {
        const { container, rows } = await mount();

        expect(container.textContent).toContain("PASSENGERS");
        expect(rows).toHaveLength(4);
    });

    /** The form numbers its passengers, in the person page's unit. */
    it("draws every box in a row, each writing to its own field, the numbers closed", async () => {
        const [row] = (await mount()).rows;
        const section = row.section();

        await expectEveryBoxWritesItsField(row, {
            closed: [section.personNumber, section.unitNumber],
            lists: [
                [section.state, ValueListId.state],
                [section.injuryStatus, TR310ValueListId.injuryStatus],
                [section.sex, TR310ValueListId.gender],
                [section.ejection, TR310ValueListId.ejection],
                [section.medicalFacilityTransport, TR310ValueListId.medicalFacilityTransport],
                [section.airBagDeployment, TR310ValueListId.airBagDeployment],
                [section.safetyEquipment, TR310ValueListId.safetyEquipmentUse],
                [section.restraintDevice, TR310ValueListId.restraintDevice],
                [section.headInjury, TR310ValueListId.yesNo]
            ]
        });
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
