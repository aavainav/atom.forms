import { describe, expect, it } from "vitest";

import WarningPage from "../../../src/components/warning-page/warning-page";
import { getPageFieldIds, mountPage, warningPage } from "../../fixtures/section";

describe("WarningPage", () => {
    it("draws every section's boxes", async () => {
        const { page } = await mountPage(warningPage, WarningPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** The wizard layout shows one marked section at a time, so each must be marked, and the paper headings left to paper. */
    it("marks each section for the wizard layout, its headings shown only on paper", async () => {
        const { container, page } = await mountPage(warningPage, WarningPage);
        const marks = Array.from(container.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"));
        const sections = [page.getHeaderSection(), page.getPersonSection(), page.getVehicleSection(), page.getStopSection(), page.getReasonSection(), page.getOfficerSection()];

        expect(marks).toEqual(sections.map(section => section.definition.id));
        expect(Array.from(container.querySelectorAll(".f-show-in--paper"), heading => heading.textContent)).toEqual(["DEMO WARNING", "PERSON", "VEHICLE", "STOP", "REASON FOR STOP (CHECK ALL THAT APPLY)"]);
    });

    /** A person and a vehicle each come from their own lookup, so each lands on its own section. */
    it("takes a dropped person on the person, and a vehicle on the vehicle", async () => {
        const { container, page } = await mountPage(warningPage, WarningPage);
        const zones = Array.from(container.querySelectorAll(".f-dropzone"));
        const boxIn = (zone: Element, id: string | undefined) => zone.contains(document.getElementById(id!));

        expect(zones).toHaveLength(2);
        expect(boxIn(zones[0], page.getPersonSection().getFirstName().id)).toBe(true);
        expect(boxIn(zones[1], page.getVehicleSection().getPlate().id)).toBe(true);
        expect(zones.some(zone => boxIn(zone, page.getStopSection().getLocation().id))).toBe(false);
    });
});
