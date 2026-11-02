import { describe, expect, it } from "vitest";

import { CitationPageModel } from "../../src/models/citation-page/citation-page";
import { createForm } from "../fixtures/form";

/** The form's first citation page, with its charge's statute and description as given. */
async function pageWith(statute: string, description: string): Promise<CitationPageModel> {
    const page = (await createForm()).getCitationPages()[0];
    const charge = page.getChargeSection();

    return page.set(page.chargeSection, charge.set(charge.statute, charge.getStatute().setValue(statute)).set(charge.description, charge.getDescription().setValue(description)));
}

describe("CitationPageModel", () => {
    /** It heads the charge's entry in the wizard's list of violations. */
    /** In capitals, as the boxes keep them. */
    it("sums its charge up as the statute and the description", async () => {
        expect((await pageWith("4-5-10", "Speeding")).getSummary()).toBe("4-5-10 - SPEEDING");
    });

    it("says whichever of the two is filled when only one is", async () => {
        expect((await pageWith("4-5-10", "")).getSummary()).toBe("4-5-10");
        expect((await pageWith("", "Speeding")).getSummary()).toBe("SPEEDING");
    });

    it("says nothing while neither is filled", async () => {
        expect((await pageWith("", "")).getSummary()).toBeUndefined();
    });
});
