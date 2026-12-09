import { describe, expect, it } from "vitest";

import { RecordPageModel } from "../../../src/models/record-page/record-page";
import { SearchesSectionModel } from "../../../src/models/record-page/searches-section";
import { createForm } from "../../fixtures/form";

/** The searches section of a fresh warning. */
async function createSection(): Promise<SearchesSectionModel> {
    return (await createForm()).getRecordPageCollection().getFirstPage<RecordPageModel>().getSearchesSection();
}

describe("SearchesSectionModel", () => {
    it("closes and clears the consent answers until consent is asked for", async () => {
        const section = await createSection();
        const asked = section.setConsentSearchRequested(true).selectConsentRequested(section.consentSearchRequestedYes);
        const unasked = asked.setConsentSearchRequested(false);

        expect(asked.getConsentSearchRequestedYes().getIsEnabled()).toBe(true);
        expect(unasked.getConsentSearchRequestedYes().getValue()).toBe(false);
        expect(unasked.getConsentSearchRequestedYes().disabledReasons).toEqual(["answer"]);
    });

    /** The gate sets only its own reason, so ticking it can't undo the host's lock. */
    it("leaves a box the host locked closed when its gate opens", async () => {
        const section = await createSection();
        const locked = section.set(section.consentGivenYes, section.getConsentGivenYes().setDisabled("host", true));

        expect(locked.setConsentGiven(true).getConsentGivenYes().getIsLocked()).toBe(true);
    });
});
