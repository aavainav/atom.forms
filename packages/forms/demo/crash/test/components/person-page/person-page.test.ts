import { describe, expect, it } from "vitest";

import PersonPage from "../../../src/components/person-page/person-page";
import { PassengersSectionModel } from "../../../src/models/person-page/passengers-section";
import { expectSectionsMarked, getPageFieldIds, mountPage, personPage } from "../../fixtures/section";

describe("PersonPage", () => {
    it("draws every section's boxes, passenger rows included, and never the hidden link", async () => {
        const { page } = await mountPage(personPage, PersonPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
        expect(document.getElementById(page.getPersonHeaderSection().getUnitId().id!)).toBeNull();
    });

    /** A person dragged from a lookup fills in who they are, and none of the passengers. */
    it("takes a dropped person on the person section alone", async () => {
        const { container, page } = await mountPage(personPage, PersonPage);
        const zones = container.querySelectorAll(".f-dropzone");
        const [firstRow] = page.getPassengersSection().getSections<PassengersSectionModel>();

        expect(zones).toHaveLength(1);
        expect(zones[0].contains(document.getElementById(page.getPersonSection().getFirstName().id!))).toBe(true);
        expect(zones[0].contains(document.getElementById(firstRow.getFirstName().id!))).toBe(false);
    });

    it("marks each section for the wizard layout, its headings shown only on paper", async () => {
        const { container, page } = await mountPage(personPage, PersonPage);

        // each passenger row's numbers are the form's to give, so the wizard leaves them out
        expectSectionsMarked(container, page, ["PASSENGERS", "Person # Unit # ", "Person # Unit # ", "Person # Unit # "]);
    });
});
