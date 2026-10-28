import { describe, expect, it } from "vitest";

import SupplementPage from "../../../src/components/supplement-page/supplement-page";
import { getPageFieldIds, mountPage, supplementPage } from "../../fixtures/section";

describe("SupplementPage", () => {
    it("draws every section's boxes", async () => {
        const { page } = await mountPage(supplementPage, SupplementPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** The wizard layout shows one marked section at a time, so each must be marked. */
    it("marks each section for the wizard layout", async () => {
        const { container, page } = await mountPage(supplementPage, SupplementPage);
        const marks = Array.from(container.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"));

        expect(marks).toEqual([page.witnessSection, page.registeredOwnerSection, page.statusSection, page.notesSection].map(definition => definition.id));
    });
});
