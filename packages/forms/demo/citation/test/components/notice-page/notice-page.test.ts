import { describe, expect, it } from "vitest";

import NoticePage from "../../../src/components/notice-page/notice-page";
import { getPageFieldIds, mountPage, noticePage } from "../../fixtures/section";

describe("NoticePage", () => {
    it("tells the violator what they must do", async () => {
        const { container } = await mountPage(noticePage, NoticePage);

        expect(container.textContent).toContain("NOTICE");
        expect(container.textContent).toContain("appear before the court");
    });

    it("draws the court's boxes", async () => {
        const { page } = await mountPage(noticePage, NoticePage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** The wizard layout shows one marked section at a time, so the notice, having no boxes, is left out of it. */
    it("marks the court's section for the wizard layout, and leaves the notice unmarked", async () => {
        const { container, page } = await mountPage(noticePage, NoticePage);

        expect(Array.from(container.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"))).toEqual([null, page.getCourtSection().definition.id]);
    });
});
