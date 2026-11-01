import { describe, expect, it } from "vitest";

import RecordPage from "../../../src/components/record-page/record-page";
import { getPageFieldIds, mountPage, recordPage } from "../../fixtures/section";

describe("RecordPage", () => {
    /** The person section is drawn in three parts, so this is what catches a box none of them draws. */
    it("draws a box for every field on the page", async () => {
        const { page } = await mountPage(recordPage, RecordPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });
});
