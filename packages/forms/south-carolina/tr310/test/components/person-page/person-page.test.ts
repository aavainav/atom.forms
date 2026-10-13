import { describe, expect, it } from "vitest";

import PersonPage from "../../../src/components/person-page/person-page";
import { getPageFieldIds, mountPage, personPage } from "../../fixtures/section";

describe("PersonPage", () => {
    it("draws every section's boxes, passenger rows included", async () => {
        const { page } = await mountPage(personPage, PersonPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** A person dragged from a lookup fills in who they are, and nothing else on the page. */
    it("takes a dropped person on the person section alone", async () => {
        const { container, page } = await mountPage(personPage, PersonPage);
        const zones = container.querySelectorAll(".f-dropzone");
        const person = page.getPersonSection();

        expect(zones).toHaveLength(1);
        expect(zones[0].contains(document.getElementById(person.getFirstName().id!))).toBe(true);
        expect(zones[0].contains(document.getElementById(page.getDriverLicenseSection().getNumber().id!))).toBe(false);
    });
});
