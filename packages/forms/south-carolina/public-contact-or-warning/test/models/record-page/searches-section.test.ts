import { describe, expect, it } from "vitest";

import { RecordPageModel } from "../../../src/models/record-page/record-page";
import { SearchesSectionModel } from "../../../src/models/record-page/searches-section";
import { createForm } from "../../fixtures/form";

/** The searches section of a fresh warning. */
async function createSection(): Promise<SearchesSectionModel> {
    return (await createForm()).getRecordPageCollection().getFirstPage<RecordPageModel>().getSearchesSection();
}

describe("SearchesSectionModel", () => {
    it("ticks one answer of a consent pair and unticks the other", async () => {
        const section = await createSection();
        const yes = section.selectConsentRequested(section.consentSearchRequestedYes);
        const no = yes.selectConsentRequested(section.consentSearchRequestedNo);

        expect(yes.getConsentSearchRequestedYes().getValue()).toBe(true);
        expect(no.getConsentSearchRequestedYes().getValue()).toBe(false);
        expect(no.getConsentSearchRequestedNo().getValue()).toBe(true);
    });

    it("keeps the two consent pairs apart", async () => {
        const section = await createSection();
        const given = section.selectConsentGiven(section.consentGivenNo);

        expect(given.getConsentGivenNo().getValue()).toBe(true);
        expect(given.getConsentSearchRequestedYes().getValue()).toBe(false);
        expect(given.getConsentSearchRequestedNo().getValue()).toBe(false);
    });
});
