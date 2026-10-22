import { describe, expect, it } from "vitest";

import { CitationHeader } from "../../../src/components/citation-page/citation-header";
import { citationPage, mountSection } from "../../fixtures/section";

describe("CitationHeader", () => {
    /** The host deals each charge its number, so nobody may change it. */
    it("draws the charge's citation number, closed", async () => {
        const mounted = await mountSection(citationPage, page => page.chargeSection, CitationHeader);
        const box = mounted.box(mounted.section().citationNumber) as HTMLInputElement;

        expect(box).not.toBeNull();
        expect(box.disabled).toBe(true);
    });

    /** Marked with the charge, so the wizard shows the number at the top of the charge's step; the title is the printed page's. */
    it("is marked with the charge, its title shown only on paper", async () => {
        const mounted = await mountSection(citationPage, page => page.chargeSection, CitationHeader);

        expect(Array.from(document.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"))).toEqual([mounted.section().definition.id]);
        expect(Array.from(document.querySelectorAll(".f-show-in--paper"), title => title.textContent)).toEqual(["DEMO CITATION"]);
    });
});
