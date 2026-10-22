import { describe, expect, it } from "vitest";

import { PageCollection } from "../../src/models/page-collection";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import { chargePage, createDealer, createNumberedForm, numberedChargeSection } from "../fixtures/numbered-form";
import { createRowsForm, getRow, rowFields, setRowValue } from "../fixtures/rows-form";

describe("SectionModel", () => {
    describe("getIsFilled", () => {
        it("is not filled while it holds nothing", async () => {
            expect(getRow(await createRowsForm(), 0).getIsFilled()).toBe(false);
        });

        it("is not filled by a field the form numbers", async () => {
            const form = setRowValue(await createRowsForm(), 0, rowFields.position, "2");

            expect(getRow(form, 0).getIsFilled()).toBe(false);
        });

        /** A charge holding only the ticket number it was dealt holds no charge yet. */
        it("is not filled by a number the host gave", async () => {
            const page = (await (await createNumberedForm()).assignNumbers(createDealer().assign)).get<PageCollection>(chargePage).getFirstPage<PageModel>();

            expect(page.get<SectionModel>(numberedChargeSection).getIsFilled()).toBe(false);
        });

        it("is filled once any other field is answered", async () => {
            const form = setRowValue(await createRowsForm(), 0, rowFields.name, "Bea");

            expect(getRow(form, 0).getIsFilled()).toBe(true);
        });
    });

    describe("clearAutoNumbered", () => {
        it("sets the fields the form numbers back to their default, and leaves the rest", async () => {
            const form = setRowValue(setRowValue(await createRowsForm(), 0, rowFields.position, "2"), 0, rowFields.name, "Bea");
            const cleared = getRow(form, 0).clearAutoNumbered();

            expect(cleared.get<StringFieldModel>(rowFields.position).getValue()).toBe("");
            expect(cleared.get<StringFieldModel>(rowFields.name).getValue()).toBe("Bea");
        });

        /** The host's number is given once and kept. */
        it("leaves a number the host gave", async () => {
            const page = (await (await createNumberedForm()).assignNumbers(createDealer().assign)).get<PageCollection>(chargePage).getFirstPage<PageModel>();
            const section = page.get<SectionModel>(numberedChargeSection);

            expect(section.clearAutoNumbered()).toBe(section);
        });

        /** `numberPages` must hand back the same form when nothing has moved. */
        it("hands back the same section when there is nothing to clear", async () => {
            const row = getRow(await createRowsForm(), 0);

            expect(row.clearAutoNumbered()).toBe(row);
        });
    });
});
