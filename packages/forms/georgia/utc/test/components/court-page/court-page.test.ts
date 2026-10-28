import { describe, expect, it } from "vitest";

import CourtPage from "../../../src/components/court-page/court-page";
import { courtPage, getPageFieldIds, mountPage } from "../../fixtures/section";

describe("CourtPage", () => {
    it("draws every section's boxes", async () => {
        const { page } = await mountPage(courtPage, CourtPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** The wizard layout shows one marked section at a time, so each must be marked. */
    it("marks each section for the wizard layout", async () => {
        const { container, page } = await mountPage(courtPage, CourtPage);
        const marks = Array.from(container.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"));

        expect(marks).toEqual([page.courtActionSection, page.pleaSection, page.dispositionSection, page.judgmentSection].map(definition => definition.id));
    });
});
