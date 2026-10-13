import { describe, expect, it } from "vitest";

import UnitPage from "../../../src/components/unit-page/unit-page";
import { getPageFieldIds, mountPage, unitPage } from "../../fixtures/section";

describe("UnitPage", () => {
    it("draws every section's boxes", async () => {
        const { page } = await mountPage(unitPage, UnitPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** A vehicle and its owner come from different lookups, so each section takes its own drop. */
    it("takes a dropped vehicle on the vehicle section and a dropped owner on the owner section", async () => {
        const { container, page } = await mountPage(unitPage, UnitPage);
        const zones = Array.from(container.querySelectorAll(".f-dropzone"));
        const boxIn = (zone: Element, id: string | undefined) => zone.contains(document.getElementById(id!));

        expect(zones).toHaveLength(2);
        expect(boxIn(zones[0], page.getVehicleSection().getPlateNumber().id)).toBe(true);
        expect(boxIn(zones[1], page.getOwnerSection().getFirstName().id)).toBe(true);
        expect(zones.some(zone => boxIn(zone, page.getInsuranceSection().getCompany().id))).toBe(false);
    });
});
