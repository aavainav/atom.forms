import { describe, expect, it } from "vitest";

import NarrativePage from "../../../src/components/narrative-page/narrative-page";
import { getPageFieldIds, mountPage, narrativePage } from "../../fixtures/section";

describe("NarrativePage", () => {
    it("draws every section's boxes, the diagram and the additional passenger rows included", async () => {
        const { page } = await mountPage(narrativePage, NarrativePage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    it("draws the diagram as a box a third-party editor fills in", async () => {
        const { container } = await mountPage(narrativePage, NarrativePage);

        expect(container.querySelector(".f-external-field")).not.toBeNull();
    });
});
