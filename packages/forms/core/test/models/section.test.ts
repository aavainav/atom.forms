import { describe, expect, it } from "vitest";

import { StringFieldModel } from "../../src/models/string-field";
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

        /** `numberPages` must hand back the same form when nothing has moved. */
        it("hands back the same section when there is nothing to clear", async () => {
            const row = getRow(await createRowsForm(), 0);

            expect(row.clearAutoNumbered()).toBe(row);
        });
    });
});
