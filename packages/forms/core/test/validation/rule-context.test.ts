import { describe, expect, it } from "vitest";

import { PageCollection } from "../../src/models/page-collection";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import { RuleContext } from "../../src/validation/rule-context";
import { createRowsForm, rowFields, rowsPage, setRowValue, titleFields, titleSection } from "../fixtures/rows-form";

/** A rows form whose rows are named Ann, Bea and Cal, and whose title is "Passengers". */
async function named() {
    let form = await createRowsForm();
    ["Ann", "Bea", "Cal"].forEach((name, index) => { form = setRowValue(form, index, rowFields.name, name); });

    const collection = form.get<PageCollection>(rowsPage);
    const page = collection.pages[0];
    const title = page.get<SectionModel>(titleSection);
    form = form.set(rowsPage, collection.replace(0, page.set(titleSection, title.set(titleFields.title, title.get<StringFieldModel>(titleFields.title).setValue("Passengers")))));

    return { form, page: form.get<PageCollection>(rowsPage).pages[0] };
}

describe("RuleContext", () => {
    it("reads a row's field from the row it is bound to", async () => {
        const { form, page } = await named();

        expect(new RuleContext(form, page, 1).getField(rowFields.name)?.getValue()).toBe("BEA");
        expect(new RuleContext(form, page, 2).getField(rowFields.name)?.getValue()).toBe("CAL");
    });

    it("reads the first row's field when bound to no row", async () => {
        const { form, page } = await named();

        expect(new RuleContext(form, page).getField(rowFields.name)?.getValue()).toBe("ANN");
    });

    it("reads an ordinary section's field as before, whatever row it is bound to", async () => {
        const { form, page } = await named();

        expect(new RuleContext(form, page, 2).getField(titleFields.title)?.getValue()).toBe("PASSENGERS");
    });

    it("finds nothing for a row the collection does not have", async () => {
        const { form, page } = await named();

        expect(new RuleContext(form, page, 5).getField(rowFields.name)).toBeUndefined();
    });
});
