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
});
