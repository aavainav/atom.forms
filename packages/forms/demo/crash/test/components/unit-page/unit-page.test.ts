import { describe, expect, it } from "vitest";

import UnitPage from "../../../src/components/unit-page/unit-page";
import { expectSectionsMarked, getPageFieldIds, mountPage, unitPage } from "../../fixtures/section";

describe("UnitPage", () => {
    it("draws every section's boxes, and never the page's own id", async () => {
        const { page } = await mountPage(unitPage, UnitPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
        expect(document.getElementById(page.getUnitHeaderSection().getUnitId().id!)).toBeNull();
    });

    it("takes a dropped vehicle on the vehicle section", async () => {
        const { container, page } = await mountPage(unitPage, UnitPage);
        const zones = container.querySelectorAll(".f-dropzone");

        expect(zones).toHaveLength(1);
        expect(zones[0].contains(document.getElementById(page.getVehicleSection().getPlate().id!))).toBe(true);
    });

    it("marks each section for the wizard layout, its headings shown only on paper", async () => {
        const { container, page } = await mountPage(unitPage, UnitPage);

        expectSectionsMarked(container, page, ["VIOLATIONS"]);
    });
});
