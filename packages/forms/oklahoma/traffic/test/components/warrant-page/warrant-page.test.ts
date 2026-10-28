import { describe, expect, it } from "vitest";

import WarrantPage from "../../../src/components/warrant-page/warrant-page";
import { getPageFieldIds, mountPage, warrantPage } from "../../fixtures/section";

describe("WarrantPage", () => {
    it("draws every section's boxes", async () => {
        const { page } = await mountPage(warrantPage, WarrantPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** The wizard layout shows one marked section at a time, so each must be marked. */
    it("marks each section for the wizard layout", async () => {
        const { container, page } = await mountPage(warrantPage, WarrantPage);
        const marks = Array.from(container.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"));

        expect(marks).toEqual([page.complaintSection, page.certificationSection, page.warrantSection].map(definition => definition.id));
    });
});
