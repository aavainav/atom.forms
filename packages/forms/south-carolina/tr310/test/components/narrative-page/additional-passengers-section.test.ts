import { describe, expect, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { AdditionalPassengersSection } from "../../../src/components/narrative-page/additional-passengers-section";
import { TR310ValueListId } from "../../../src/value-lists";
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
        const section = row.section();

        await expectEveryBoxWritesItsField(row, {
            closed: [section.personNumber],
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
