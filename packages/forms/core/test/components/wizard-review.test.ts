// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount } from "@common/testing";

import { FWizardReview } from "../../src/components/wizard/wizard-review";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { FieldDefinition } from "../../src/models/field-definition";
import { FieldModel, TValueType } from "../../src/models/field";
import { FormModel } from "../../src/models/form";
import { SectionCollection } from "../../src/models/section-collection";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import { addCitationPage, chargeFields, chargeSection, createTestForm, setFieldValue, violatorFields, violatorSection } from "../fixtures/citation-form";
import { createRowsForm, rowFields, rowsDefinition, setRowValue } from "../fixtures/rows-form";
import { IRuleIssue, RuleIssueSeverity } from "../../src/validation/rule-issue";

/** The review over a form's own steps, as the layout controller lays them out, its Edit spied on. */
function review(form: FormModel<any>, isEditable = true, issues: ReadonlyArray<IRuleIssue> = []) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);
    controllers.getNavigationController().setPageIds(form.getPages().map(page => page.id!));

    const onEdit = vi.fn();
    const onFix = vi.fn();
    const layout = controllers.getLayoutController();
    const locateIssue = (issue: IRuleIssue) => layout.locate({ fieldId: issue.field.id, pageId: form.getPageIdForIssue(issue) ?? "" });
    const { container } = mount(createElement(FWizardReview, { form, isEditable, issues, steps: layout.getSteps(), locateIssue, onEdit, onFix }));

    const cards = () => Array.from(container.querySelectorAll(".f-wizard-review__card"), card => ({
        answers: Array.from(card.querySelectorAll("dt"), term => `${term.textContent}: ${term.nextElementSibling!.textContent}`),
        edit: card.querySelector<HTMLButtonElement>(".f-wizard-review__title button"),
        issues: Array.from(card.querySelectorAll(".f-wizard-review__issue-text"), issue => issue.textContent),
        isEmpty: !!card.querySelector(".f-wizard-review__empty"),
        title: card.querySelector(".f-wizard-review__title span")!.textContent
    }));

    const banner = () => container.querySelector(".f-wizard-review__banner");
    const fixes = () => Array.from(container.querySelectorAll<HTMLButtonElement>(".f-wizard-review__issue button"));

    return { banner, cards, fixes, onEdit, onFix };
}

describe("FWizardReview", () => {
    it("draws a card a step, and one for each entry of a list", async () => {
        const { cards } = review(await addCitationPage(await createTestForm()));

        expect(cards().map(card => card.title)).toEqual(["Violator", "Charge 1", "Charge 2"]);
    });

    it("shows each filled box as its label and what it holds: an option's description, Yes for a tick, the text as typed", async () => {
        let form = await addCitationPage(await createTestForm());
        form = setFieldValue(form, violatorSection, violatorFields.firstName, "Dana");
        form = setFieldValue(form, chargeSection, chargeFields.offenseCode, { value: "1", description: "Speeding" });
        form = setFieldValue(form, chargeSection, chargeFields.isSpeedingRelated, true);
        form = setFieldValue(form, chargeSection, chargeFields.offenseDescription, "Ran the stop sign", 1);

        const [violator, first, second] = review(form).cards();

        expect(violator.answers).toEqual(["First name: Dana"]);
        expect(first.answers).toEqual(expect.arrayContaining(["Speeding related: Yes", "Offense code: Speeding"]));
        expect(second.answers).toEqual(["Offense description: Ran the stop sign"]);
    });

    it("leaves empty boxes out, and says so of a card with nothing filled in", async () => {
        const [violator] = review(await createTestForm()).cards();

        expect(violator.answers).toEqual([]);
        expect(violator.isEmpty).toBe(true);
    });

    it("names a collection's rows, numbered, beside their boxes", async () => {
        const rows = review(setRowValue(await createRowsForm(), 1, rowFields.name, "Bo")).cards().find(card => card.title === "Rows")!;

        expect(rows.answers).toEqual(["Rows 2 · Name: Bo"]);
    });

    it("hands Edit back the step, and the entry of a list", async () => {
        const form = await addCitationPage(await createTestForm());
        const { cards, onEdit } = review(form);

        act(() => cards()[0].edit!.click());
        act(() => cards()[2].edit!.click());

        expect(onEdit.mock.calls).toEqual([[{ rowIndex: 0, stepIndex: 0 }], [{ instance: { pageId: form.getPages()[1].id, stepIndex: 0 }, rowIndex: 0, stepIndex: 1 }]]);
    });

    it("offers no Edit on a report that is only read", async () => {
        expect(review(await createTestForm(), false).cards().map(card => card.edit)).toEqual([null, null]);
    });

    describe("what the check found", () => {
        /** An issue on one box of the form, as a check raises it. */
        function issueOn(form: FormModel<any>, pageIndex: number, section: typeof chargeSection | typeof violatorSection, field: FieldDefinition<FieldModel<TValueType>>, severity = RuleIssueSeverity.error): IRuleIssue {
            return { field: form.getPages()[pageIndex].get<SectionModel>(section).get<FieldModel<TValueType>>(field), message: "Required", section, severity };
        }

        it("says the report is ready, ready with warnings to check, or how many errors there are to fix", async () => {
            const form = await createTestForm();
            const warning = issueOn(form, 0, violatorSection, violatorFields.firstName, RuleIssueSeverity.warning);
            const error = issueOn(form, 0, chargeSection, chargeFields.offenseDescription);

            expect(review(form).banner()!.textContent).toBe("Ready");
            expect(review(form, true, [warning]).banner()!.textContent).toContain("Ready, with 1 warning to check");
            expect(review(form, true, [error, { ...error, message: "Too long" }]).banner()!.textContent).toContain("2 errors to fix");
        });

        it("lists an issue on its section's card, or on its entry's", async () => {
            const form = await addCitationPage(await createTestForm());
            const [violator, , second] = review(form, true, [issueOn(form, 0, violatorSection, violatorFields.firstName), issueOn(form, 1, chargeSection, chargeFields.offenseDescription)]).cards();

            expect(violator.issues).toEqual(["First name: Required"]);
            expect(second.issues).toEqual(["Offense description: Required"]);
        });

        it("says a message that names its box as it is, and tells one that doesn't which box", async () => {
            const form = await createTestForm();
            const named = { ...issueOn(form, 0, violatorSection, violatorFields.firstName), message: "First name is required" };
            const bare = issueOn(form, 0, chargeSection, chargeFields.offenseDescription);
            const [violator, charge] = review(form, true, [named, bare]).cards();

            expect(violator.issues).toEqual(["First name is required"]);
            expect(charge.issues).toEqual(["Offense description: Required"]);
        });

        it("names a row's issue by its row", async () => {
            const form = await createRowsForm();
            const field = form.getPages()[0].get<SectionCollection<SectionModel>>(rowsDefinition).getSections<SectionModel>()[1].get<FieldModel<TValueType>>(rowFields.name);
            const rows = review(form, true, [{ field, message: "Required", section: rowsDefinition, sectionOrdinal: 1, severity: RuleIssueSeverity.error }]).cards().find(card => card.title === "Rows")!;

            expect(rows.issues).toEqual(["Rows 2 · Name: Required"]);
        });

        it("hands Fix the issue, to be put right where its box is", async () => {
            const form = await addCitationPage(await createTestForm());
            const issue = issueOn(form, 1, chargeSection, chargeFields.offenseDescription);
            const { fixes, onFix } = review(form, true, [issue]);

            act(() => fixes()[0].click());

            expect(onFix).toHaveBeenCalledWith(issue);
        });

        it("still says an issue that is on no step, under the banner, with nowhere to fix it", async () => {
            const form = await createTestForm();
            const stray = { ...issueOn(form, 0, violatorSection, violatorFields.firstName), field: new StringFieldModel({ label: "Stray", name: "stray", value: "" }) };
            const { banner, fixes } = review(form, true, [stray]);

            expect(banner()!.textContent).toContain("Stray: Required");
            expect(fixes()).toEqual([]);
        });

        it("shows no check at all on a report that is only read", async () => {
            const form = await createTestForm();
            const { banner, cards } = review(form, false, [issueOn(form, 0, violatorSection, violatorFields.firstName)]);

            expect(banner()).toBeNull();
            expect(cards()[0].issues).toEqual([]);
        });
    });
});
