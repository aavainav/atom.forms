import { describe, expect, it } from "vitest";

import { PageCollection } from "../../src/models/page-collection";
import { SectionModel } from "../../src/models/section";
import { FieldModel, TValueType } from "../../src/models/field";
import { findField, locateField } from "../../src/utils/field-location";
import { addCitationPage, chargeFields, chargeSection, citationPage, createTestForm, TestCitationForm } from "../fixtures/citation-form";

/** The id of the offense description on the page at the given index. */
function offenseDescriptionId(form: TestCitationForm, pageIndex: number): string {
    const page = form.get<PageCollection>(citationPage).findPageByIndex(pageIndex);

    return page.get<SectionModel>(chargeSection).get<FieldModel<TValueType>>(chargeFields.offenseDescription).id ?? "";
}

const secondDescription = { field: "offense-description", page: "citation", pageOrdinal: 1, section: "charge", sectionOrdinal: 0 };

describe("field locations", () => {
    it("locates a field by the names and positions that outlast a load", async () => {
        const form = await addCitationPage(await createTestForm());

        expect(locateField(form, offenseDescriptionId(form, 1))).toEqual(secondDescription);
    });

    it("locates nothing for an id the form does not hold", async () => {
        expect(locateField(await createTestForm(), "missing")).toBeUndefined();
    });

    it("finds the field at a location in a form built afresh, where every id is new", async () => {
        const form = await addCitationPage(await createTestForm());
        const pageId = form.get<PageCollection>(citationPage).findPageByIndex(1).id;

        expect(findField(form, secondDescription)).toEqual({ fieldId: offenseDescriptionId(form, 1), pageId });
    });

    it("finds nothing at a location the form no longer has", async () => {
        expect(findField(await createTestForm(), secondDescription)).toBeUndefined();
    });
});
