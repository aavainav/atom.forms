// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount } from "@common/testing";

import { FWizardReview } from "../../src/components/wizard/wizard-review";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { ILayoutController } from "../../src/controllers/layout-controller";
import { INavigationController } from "../../src/controllers/navigation-controller";
import { ControllerManagerContext } from "../../src/hooks/use-controller-manager";
import { useControllerState } from "../../src/hooks/use-controller-state";
import { FieldDefinition } from "../../src/models/field-definition";
import { FieldModel, TValueType } from "../../src/models/field";
import { FormModel } from "../../src/models/form";
import { SectionCollection } from "../../src/models/section-collection";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import { addCitationPage, chargeFields, chargeSection, createTestForm, setFieldValue, violatorFields, violatorSection } from "../fixtures/citation-form";
import { createRowsForm, rowFields, rowsDefinition, setRowValue } from "../fixtures/rows-form";
import { IRuleIssue, RuleIssueSeverity } from "../../src/validation/rule-issue";

/** The review over a form's own steps, as the layout controller lays them out, which keeps its cards open or closed; its Edit and Fix spied on. */
function review(form: FormModel<any>, isEditable = true, issues: ReadonlyArray<IRuleIssue> = []) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);
    controllers.getController<INavigationController>(INavigationController).setPageIds(form.getPages().map(page => page.id!));

    const onEdit = vi.fn();
    const onFix = vi.fn();
    const layout = controllers.getController<ILayoutController>(ILayoutController);
    const locateIssue = (issue: IRuleIssue) => layout.locate({ fieldId: issue.field.id, pageId: form.getPageIdForIssue(issue) ?? "" });

    // as the wizard draws it: the cards open or closed as the layout controller holds them
    const Review = () => createElement(FWizardReview, {
        isEditable,
        issues,
        openCards: useControllerState<ILayoutController, ReadonlyMap<string, boolean>>(ILayoutController, current => current.reviewCards),
        steps: layout.getSteps(),
        getAnswers: steps => layout.getAnswers(steps),
        locateIssue,
        onEdit,
        onFix,
        onOpenCards: (keys, isOpen) => layout.setReviewCardsOpen(keys, isOpen)
    });
    const { container } = mount(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(Review)));

    const cards = () => Array.from(container.querySelectorAll(".f-accordion"), card => ({
        answers: Array.from(card.querySelectorAll("dt"), term => `${term.textContent}: ${term.nextElementSibling!.textContent}`),
        edit: card.querySelector<HTMLButtonElement>(".f-accordion__actions button"),
        issues: Array.from(card.querySelectorAll(".f-wizard-review__issue-text"), issue => issue.textContent),
        isEmpty: !!card.querySelector(".f-wizard-answers__empty"),
        isOpen: card.querySelector(".f-accordion__toggle")!.getAttribute("aria-expanded") === "true",
        summary: card.querySelector(".f-accordion__summary")!.textContent,
        title: card.querySelector(".f-accordion__heading")!.textContent,
        toggle: card.querySelector<HTMLButtonElement>(".f-accordion__toggle")!
    }));

    const banner = () => container.querySelector(".f-wizard-review__banner");
    const expandAll = () => container.querySelector<HTMLButtonElement>(".f-wizard-review__actions button")!;
    const fixes = () => Array.from(container.querySelectorAll<HTMLButtonElement>(".f-wizard-review__issue button"));
    /** Opens every card, as reading a report through takes. */
    const openAll = () => act(() => expandAll().click());

    return { banner, cards, expandAll, fixes, onEdit, onFix, openAll };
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

        const { cards, openAll } = review(form);
        openAll();
        const [violator, first, second] = cards();

        expect(violator.answers).toEqual(["First name: DANA"]);
        expect(first.answers).toEqual(expect.arrayContaining(["Speeding related: Yes", "Offense code: Speeding"]));
        expect(second.answers).toEqual(["Offense description: RAN THE STOP SIGN"]);
    });

    it("leaves empty boxes out, and says so of a card with nothing filled in", async () => {
        const { cards, openAll } = review(await createTestForm());
        openAll();
        const [violator] = cards();

        expect(violator.answers).toEqual([]);
        expect(violator.isEmpty).toBe(true);
    });

    it("names a collection's rows, numbered, beside their boxes", async () => {
        const { cards, openAll } = review(setRowValue(await createRowsForm(), 1, rowFields.name, "Bo"));
        openAll();
        const rows = cards().find(card => card.title === "Rows")!;

        expect(rows.answers).toEqual(["Rows 2 · Name: BO"]);
    });

    describe("opening and closing the cards", () => {
        it("starts every card closed on a report with nothing to look at, saying what each holds", async () => {
            const form = setFieldValue(await createTestForm(), violatorSection, violatorFields.firstName, "Dana");

            expect(review(form).cards().map(card => [card.isOpen, card.summary])).toEqual([[false, "1 answer"], [false, "Nothing filled in"]]);
        });

        it("opens a card the officer opens, and keeps it so", async () => {
            const { cards } = review(setFieldValue(await createTestForm(), violatorSection, violatorFields.firstName, "Dana"));

            act(() => cards()[0].toggle.click());

            expect(cards()[0].isOpen).toBe(true);
            expect(cards()[0].answers).toEqual(["First name: DANA"]);
            expect(cards()[1].isOpen).toBe(false);
        });

        it("opens every card with Expand all, and closes them with Collapse all once all are open", async () => {
            const { cards, expandAll } = review(await addCitationPage(await createTestForm()));

            expect(expandAll().textContent).toBe("Expand all");

            act(() => expandAll().click());
            expect(cards().every(card => card.isOpen)).toBe(true);
            expect(expandAll().textContent).toBe("Collapse all");

            act(() => expandAll().click());
            expect(cards().some(card => card.isOpen)).toBe(false);
        });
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

        it("opens the cards with an issue on them, counting what was found, and leaves the rest closed", async () => {
            const form = await addCitationPage(await createTestForm());
            const error = issueOn(form, 1, chargeSection, chargeFields.offenseDescription);
            const warning = issueOn(form, 1, chargeSection, chargeFields.fineAmount, RuleIssueSeverity.warning);

            expect(review(form, true, [error, warning]).cards().map(card => [card.isOpen, card.summary])).toEqual([
                [false, "Nothing filled in"],
                [false, "Nothing filled in"],
                [true, "Nothing filled in · 1 error · 1 warning"]
            ]);
        });

        it("lets the officer close a card with an issue on it", async () => {
            const form = await createTestForm();
            const { cards } = review(form, true, [issueOn(form, 0, violatorSection, violatorFields.firstName)]);

            act(() => cards()[0].toggle.click());

            expect(cards()[0].isOpen).toBe(false);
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
