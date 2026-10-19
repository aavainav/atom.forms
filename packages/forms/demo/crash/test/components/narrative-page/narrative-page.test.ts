import { describe, expect, it } from "vitest";

import NarrativePage from "../../../src/components/narrative-page/narrative-page";
import { expectSectionsMarked, getPageFieldIds, mountPage, narrativePage } from "../../fixtures/section";

describe("NarrativePage", () => {
    it("draws the narrative's box and the diagram", async () => {
        const { container, page } = await mountPage(narrativePage, NarrativePage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
        expect(container.querySelector(".f-external-field")).not.toBeNull();
    });

    it("marks each section for the wizard layout, its headings shown only on paper", async () => {
        const { container, page } = await mountPage(narrativePage, NarrativePage);

        expectSectionsMarked(container, page, ["NARRATIVE", "DIAGRAM"]);
    });
});
