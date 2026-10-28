import { describe, expect, it } from "vitest";

import DetailPage from "../../../src/components/detail-page/detail-page";
import { detailPage, getPageFieldIds, mountPage } from "../../fixtures/section";

describe("DetailPage", () => {
    it("draws every section's boxes", async () => {
        const { page } = await mountPage(detailPage, DetailPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** The wizard layout shows one marked section at a time, so each must be marked. */
    it("marks each section for the wizard layout", async () => {
        const { container, page } = await mountPage(detailPage, DetailPage);
        const marks = Array.from(container.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"));

        expect(marks).toEqual([page.recordSection, page.registeredOwnerSection, page.vehicleDetailSection, page.notesSection].map(definition => definition.id));
    });

    /** Each lookup fills the section it is dropped on, so each zone holds its own. */
    it("holds each section a record can be dropped on in a zone of its own", async () => {
        const { container, page } = await mountPage(detailPage, DetailPage);
        const zones = Array.from(container.querySelectorAll(".f-dropzone"), zone => zone.querySelector(".f-section")?.getAttribute("data-section-id"));

        expect(zones).toEqual([page.registeredOwnerSection].map(definition => definition.id));
    });
});
