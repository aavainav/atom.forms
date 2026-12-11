import { describe, expect, it } from "vitest";

import { PageCollection } from "../../../src/models/page-collection";
import { SectionFilledCondition } from "../../../src/validation/conditions/section-filled-condition";
import { RuleContext } from "../../../src/validation/rule-context";
import { createRowsForm, rowFields, rowsDefinition, rowsPage, setRowValue, TestRowsForm } from "../../fixtures/rows-form";

/** A context bound to the row at `index` of the form's only page. */
const rowContext = (form: TestRowsForm, index: number) => new RuleContext(form, form.get<PageCollection>(rowsPage).pages[0], index);

describe("SectionFilledCondition", () => {
    const filled = new SectionFilledCondition(rowsDefinition);

    it("is not satisfied by a row holding nothing", async () => {
        const form = await createRowsForm();

        expect(filled.isSatisfied(rowContext(form, 0))).toBe(false);
    });

    it("is satisfied by a row holding any answer, and reads the row it is bound to", async () => {
        const form = setRowValue(await createRowsForm(), 1, rowFields.name, "Bea");

        expect(filled.isSatisfied(rowContext(form, 1))).toBe(true);
        expect(filled.isSatisfied(rowContext(form, 0))).toBe(false);
    });

    /** A row's own numbers are written for it, so they say nothing about whether anyone is in it. */
    it("ignores the fields it is told to", async () => {
        const form = setRowValue(await createRowsForm(), 0, rowFields.number, "2");

        expect(new SectionFilledCondition(rowsDefinition, [rowFields.number]).isSatisfied(rowContext(form, 0))).toBe(false);
        expect(filled.isSatisfied(rowContext(form, 0))).toBe(true);
    });

    /** The form numbers a row's position, so a row holding only that holds no one. */
    it("ignores a field the form numbers without being told to", async () => {
        const form = setRowValue(await createRowsForm(), 0, rowFields.position, "2");

        expect(filled.isSatisfied(rowContext(form, 0))).toBe(false);
    });

    it("reads the row's fields, apart from those numbered and those named", () => {
        expect(filled.getFields()).toEqual([rowFields.name, rowFields.number, rowFields.seat, rowFields.belted]);
        expect(new SectionFilledCondition(rowsDefinition, [rowFields.number]).getFields()).toEqual([rowFields.name, rowFields.seat, rowFields.belted]);
    });

    it("counts an option box left at its blank pair as empty, and one chosen as an answer", async () => {
        const blank = setRowValue(await createRowsForm(), 0, rowFields.seat, { value: "", description: "" });
        const chosen = setRowValue(await createRowsForm(), 0, rowFields.seat, { value: "22", description: "SECOND ROW, MIDDLE" });

        expect(filled.isSatisfied(rowContext(blank, 0))).toBe(false);
        expect(filled.isSatisfied(rowContext(chosen, 0))).toBe(true);
    });
});
