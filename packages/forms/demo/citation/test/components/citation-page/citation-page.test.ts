import { describe, expect, it } from "vitest";

import CitationPage from "../../../src/components/citation-page/citation-page";
import { citationPage, getPageFieldIds, mountPage } from "../../fixtures/section";

describe("CitationPage", () => {
    it("draws every section's boxes", async () => {
        const { page } = await mountPage(citationPage, CitationPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** The wizard layout shows one marked section at a time, so each must be marked, and the paper headings left to paper. */
    it("marks each section for the wizard layout, its headings shown only on paper", async () => {
        const { container, page } = await mountPage(citationPage, CitationPage);
        const marks = Array.from(container.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"));

        // the header is marked with the charge, whose citation number it draws
        expect(marks).toEqual([page.getChargeSection(), page.getViolatorSection(), page.getVehicleSection(), page.getChargeSection(), page.getOfficerSection()].map(section => section.definition.id));
        expect(Array.from(container.querySelectorAll(".f-show-in--paper"), heading => heading.textContent)).toEqual(["DEMO CITATION", "VIOLATOR", "VEHICLE", "VIOLATION"]);
    });

    /** A person, a vehicle and a violation each come from their own lookup, so each lands on its own section. */
    it("takes a dropped person on the violator, a vehicle on the vehicle, and a violation on the charge", async () => {
        const { container, page } = await mountPage(citationPage, CitationPage);
        const zones = Array.from(container.querySelectorAll(".f-dropzone"));
        const boxIn = (zone: Element, id: string | undefined) => zone.contains(document.getElementById(id!));

        expect(zones).toHaveLength(3);
        expect(boxIn(zones[0], page.getViolatorSection().getFirstName().id)).toBe(true);
        expect(boxIn(zones[1], page.getVehicleSection().getPlate().id)).toBe(true);
        expect(boxIn(zones[2], page.getChargeSection().getStatute().id)).toBe(true);
        expect(zones.some(zone => boxIn(zone, page.getOfficerSection().getOfficerName().id))).toBe(false);
    });
});
