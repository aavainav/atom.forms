import { describe, expect, it } from "vitest";

import ComplaintPage from "../../../src/components/complaint-page/complaint-page";
import { complaintPage, getPageFieldIds, mountPage } from "../../fixtures/section";

describe("ComplaintPage", () => {
    it("draws every section's boxes", async () => {
        const { page } = await mountPage(complaintPage, ComplaintPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** The wizard layout shows one marked section at a time, so each must be marked. */
    it("marks each section for the wizard layout", async () => {
        const { container, page } = await mountPage(complaintPage, ComplaintPage);
        const marks = Array.from(container.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"));

        expect(marks).toEqual([page.complaintSection, page.certificationSection, page.warrantSection].map(definition => definition.id));
    });
});
