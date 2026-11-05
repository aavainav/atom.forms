import { describe, expect, it } from "vitest";

import UnitPage from "../../../../../src/revisions/2026-10/components/unit-page/unit-page";
import { VehicleSectionModel } from "../../../../../src/revisions/2026-10/models/unit-page/vehicle-section";
import { expectSectionsMarked, getPageFieldIds, mountPage, unitPage } from "../../../../fixtures/section";
import { createForm } from "../../fixtures/form";

describe("UnitPage, Rev. 10/2026", () => {
    it("draws every section's boxes, the edition's vehicle included, and never the page's own id", async () => {
        const { page } = await mountPage(unitPage, UnitPage, createForm);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
        expect(document.getElementById(page.getUnitHeaderSection().getUnitId().id!)).toBeNull();
    });

    it("takes a dropped vehicle on the vehicle section", async () => {
        const { container, page } = await mountPage(unitPage, UnitPage, createForm);
        const zones = container.querySelectorAll(".f-dropzone");
        const plateType = page.get<VehicleSectionModel>(page.vehicleSection).getPlateType();

        expect(zones).toHaveLength(1);
        expect(zones[0].contains(document.getElementById(plateType.id!))).toBe(true);
    });

    it("marks each section for the wizard layout, the edition's vehicle included", async () => {
        const { container, page } = await mountPage(unitPage, UnitPage, createForm);

        expectSectionsMarked(container, page, ["VIOLATIONS"]);
    });
});
