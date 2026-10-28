import { describe, expect, it } from "vitest";

import CitationPage from "../../../src/components/citation-page/citation-page";
import { citationPage, getPageFieldIds, mountPage } from "../../fixtures/section";

describe("CitationPage", () => {
    it("draws every section's boxes", async () => {
        const { page } = await mountPage(citationPage, CitationPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** The wizard layout shows one marked section at a time, so each must be marked. */
    it("marks each section for the wizard layout", async () => {
        const { container, page } = await mountPage(citationPage, CitationPage);
        const marks = Array.from(container.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"));

        expect(marks).toEqual([page.violationSection, page.paymentSection, page.courtSection, page.vehicleSection, page.officerSection].map(definition => definition.id));
    });

    /** Each lookup fills the section it is dropped on, so each zone holds its own. */
    it("holds each section a record can be dropped on in a zone of its own", async () => {
        const { container, page } = await mountPage(citationPage, CitationPage);
        const zones = Array.from(container.querySelectorAll(".f-dropzone"), zone => zone.querySelector(".f-section")?.getAttribute("data-section-id"));

        expect(zones).toEqual([page.violationSection, page.vehicleSection].map(definition => definition.id));
    });
});
