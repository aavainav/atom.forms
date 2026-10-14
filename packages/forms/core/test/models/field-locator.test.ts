import { beforeEach, describe, expect, it, vi } from "vitest";

import { FieldModel, TValueType } from "../../src/models/field";
import { FieldLocator } from "../../src/models/field-locator";
import { PageCollection } from "../../src/models/page-collection";
import { SectionModel } from "../../src/models/section";
import { addCitationPage, chargeFields, chargeSection, citationPage, createTestForm, TestCitationForm } from "../fixtures/citation-form";

const secondDescription = { field: "offense-description", page: "citation", pageOrdinal: 1, section: "charge", sectionOrdinal: 0 };

describe("FieldLocator", () => {
    let form: TestCitationForm;
    let locator: FieldLocator;

    beforeEach(async () => {
        form = await addCitationPage(await createTestForm());
        locator = new FieldLocator(() => form);
    });

    /** The id of the citation page at the given index. */
    function pageId(pageIndex: number): string {
        return form.get<PageCollection>(citationPage).findPageByIndex(pageIndex).id!;
    }

    /** The id of the offense description on the citation page at the given index. */
    function offenseDescriptionId(pageIndex: number): string {
        const page = form.get<PageCollection>(citationPage).findPageByIndex(pageIndex);

        return page.get<SectionModel>(chargeSection).get<FieldModel<TValueType>>(chargeFields.offenseDescription).id ?? "";
    }

    it("locates a field by the names and positions that outlast a load", () => {
        expect(locator.locate(offenseDescriptionId(1))).toEqual(secondDescription);
    });

    it("locates nothing for an id the form does not hold", () => {
        expect(locator.locate("missing")).toBeUndefined();
    });

    it("finds the field at a location in a form built afresh, where every id is new", async () => {
        form = await addCitationPage(await createTestForm());

        expect(locator.find(secondDescription)).toEqual({ fieldId: offenseDescriptionId(1), pageId: pageId(1) });
    });

    it("finds nothing at a location the form no longer has", async () => {
        form = await createTestForm();

        expect(locator.find(secondDescription)).toBeUndefined();
    });

    it("lists the fields on one page only", () => {
        const ids = locator.getFieldIds(pageId(1));

        expect(ids).toContain(offenseDescriptionId(1));
        expect(ids).not.toContain(offenseDescriptionId(0));
    });

    it("keeps the walk while the pages stay the same", () => {
        const walk = vi.spyOn(form, "getFieldPlacements");

        locator.locate(offenseDescriptionId(0));
        locator.find(secondDescription);

        expect(walk).toHaveBeenCalledTimes(1);
    });

    it("walks again once a page is added", async () => {
        locator.locate(offenseDescriptionId(0));
        form = await addCitationPage(form);

        expect(locator.find({ ...secondDescription, pageOrdinal: 2 })).toEqual({ fieldId: offenseDescriptionId(2), pageId: pageId(2) });
    });
});
