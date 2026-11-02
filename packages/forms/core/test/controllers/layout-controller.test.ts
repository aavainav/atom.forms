import { describe, expect, it, vi } from "vitest";

import { ControllerManager } from "../../src/controllers/controller-manager";
import { ILayoutController, IWizardListStep, IWizardSectionStep, WizardStep } from "../../src/controllers/layout-controller";
import { INavigationController } from "../../src/controllers/navigation-controller";
import { DefinitionFactory, defineFields } from "../../src/models/definition-factory";
import { FieldDefinition } from "../../src/models/field-definition";
import { FieldModel, TValueType } from "../../src/models/field";
import { FormModel } from "../../src/models/form";
import { HiddenFieldModel } from "../../src/models/hidden-field";
import { PageModel } from "../../src/models/page";
import { SectionCollection } from "../../src/models/section-collection";
import { SectionDefinition } from "../../src/models/section-definition";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import { addCitationPage, chargeFields, chargeSection, createTestForm, setFieldValue, violatorFields, violatorSection, TestCitationPage } from "../fixtures/citation-form";
import { createLinkedForm, personPage, unitPage } from "../fixtures/linked-form";
import { createRowsForm, rowFields, rowsDefinition, setRowValue } from "../fixtures/rows-form";
import { listStep, sectionStep } from "../fixtures/wizard-steps";

/** A page that doesn't repeat: a section of nothing but a hidden link, then two an officer fills. */
class LinkOnlyTestForm extends FormModel<any> { }
class LinkOnlyTestPage extends PageModel { }
class LinkOnlyLinkSection extends SectionModel { }
class LinkOnlyNameSection extends SectionModel { }
class LinkOnlyAddressSection extends SectionModel { }

const linkOnlyForm = DefinitionFactory.form("link-only-test", LinkOnlyTestForm, {});
const linkOnlyPage = DefinitionFactory.page("link-only", linkOnlyForm, LinkOnlyTestPage);
const linkSection = DefinitionFactory.section("link", linkOnlyPage, LinkOnlyLinkSection);
const nameSection = DefinitionFactory.section("name", linkOnlyPage, LinkOnlyNameSection);
const addressSection = DefinitionFactory.section("address", linkOnlyPage, LinkOnlyAddressSection);

const linkFields = defineFields(linkSection, { unitId: { label: "Unit Link", ctor: HiddenFieldModel } });
defineFields(nameSection, { firstName: { label: "First Name", ctor: StringFieldModel } });
const addressFields = defineFields(addressSection, { street: { label: "Street", ctor: StringFieldModel } });

/** A report's layout controller, its pages reported in the tab order given, or the form's own. */
async function setup(form?: FormModel<any>, order?: (pageIds: Array<string>) => Array<string>) {
    const manager = new ControllerManager();
    manager.loadForm(form ?? await new LinkOnlyTestForm().initialize());

    const pageIds = manager.getFormController().form.getPages().map(page => page.id!);
    manager.getController<INavigationController>(INavigationController).setPageIds(order ? order(pageIds) : pageIds);

    return { layout: manager.getController<ILayoutController>(ILayoutController), manager };
}

/** The steps, as the list step the form's only repeating page makes, then the review. */
function onlyList(steps: ReadonlyArray<WizardStep>): IWizardListStep {
    expect(steps.map(step => step.kind)).toEqual(["list", "review"]);
    return listStep(steps[0]);
}

describe("LayoutController", () => {
    it("lays a report out on paper until told otherwise, and says when it changes", async () => {
        const { layout } = await setup();
        const changed = vi.fn();
        layout.onChanged(changed);

        expect(layout.layout).toBe("paper");

        layout.setLayout("wizard");
        layout.setLayout("wizard");

        expect(layout.layout).toBe("wizard");
        expect(changed).toHaveBeenCalledOnce();
    });

    describe("its steps", () => {
        it("are a page's sections in definition order, headed by the section, when the page doesn't repeat", async () => {
            const { layout } = await setup();

            expect(layout.getSteps().map(step => [step.kind, step.title])).toEqual([["section", "Name"], ["section", "Address"], ["review", "Review"]]);
        });

        it("leave out a section holding nothing but hidden fields", async () => {
            const { layout } = await setup();

            expect(layout.getSteps().filter(step => step.kind === "section").map(step => step.section)).toEqual([nameSection, addressSection]);
        });

        /** The violator is shared, so every page holds the same one; only the charge differs. */
        it("make a repeating page's shared sections one step each, on its first page, and the rest one list", async () => {
            const { layout, manager } = await setup(await addCitationPage(await createTestForm()));
            const steps = layout.getSteps();
            const [first, second] = manager.getFormController().form.getPages();

            expect(steps.map(step => [step.kind, step.title])).toEqual([["section", "Violator"], ["list", "Charge"], ["review", "Review"]]);
            expect(sectionStep(steps[0]).pageId).toBe(first.id);

            const list = listStep(steps[1]);
            expect(list.instances.map(instance => instance.pageId)).toEqual([first.id, second.id]);
            expect(list.instances[1].steps.map(step => [step.pageId, step.title])).toEqual([[second.id, "Charge"]]);
        });

        it("name a list and its entries by the one section that differs, and a pair by its pages", async () => {
            const { layout } = await setup(await addCitationPage(await createTestForm()));
            const list = listStep(layout.getSteps()[1]);

            expect(list.instances.map(instance => instance.title)).toEqual(["Charge 1", "Charge 2"]);
        });

        it("list a pair once, an entry a pair, titled by both and holding both pages' steps", async () => {
            const { layout } = await setup(await createLinkedForm([{ id: "u1", type: "Car" }, { id: "u2", type: "Van" }], [{ name: "Ann", unitId: "u1" }, { name: "Bo", unitId: "u2" }]));
            const list = onlyList(layout.getSteps());

            expect(list.title).toBe("Person & Unit");
            expect(list.instances.map(instance => instance.title)).toEqual(["Person 1 · Unit 1", "Person 2 · Unit 2"]);
            expect(list.instances[0].steps.map(step => step.title)).toEqual(["Person Header", "Unit Header"]);
        });

        it("are led by whichever end of a pair comes first in the tabs", async () => {
            const { layout } = await setup(await createLinkedForm([{ id: "u1", type: "Car" }], [{ name: "Ann", unitId: "u1" }]), pageIds => [...pageIds].reverse());
            const list = onlyList(layout.getSteps());

            expect(list.title).toBe("Unit & Person");
            expect(list.instances.map(instance => instance.title)).toEqual(["Unit 1 · Person 1"]);
        });
    });

    describe("going between steps", () => {
        it("goes to a step, held to the steps there are, and says so only when it moves", async () => {
            const { layout } = await setup();
            const changed = vi.fn();
            layout.onChanged(changed);

            layout.goToStep(1);
            expect(layout.stepIndex).toBe(1);

            layout.goToStep(9);
            expect(layout.stepIndex).toBe(2);

            layout.goToStep(-3);
            expect(layout.stepIndex).toBe(0);

            expect(changed).toHaveBeenCalledTimes(3);
        });

        it("starts over when disposed", async () => {
            const { layout } = await setup();
            layout.setLayout("wizard");
            layout.goToStep(1);
            layout.editInstance("a-page");
            layout.setAddEntry({ add: () => undefined, getDisabledReason: () => undefined });

            layout.dispose();

            expect([layout.layout, layout.stepIndex, layout.instance, layout.addEntry]).toEqual(["paper", 0, undefined, undefined]);
        });

        /** Another report comes in: it opens on its first step, in the layout the officer chose. */
        it("goes back to the first step when reset, keeping the layout", async () => {
            const { layout } = await setup();
            layout.setLayout("wizard");
            layout.goToStep(1);
            layout.editInstance("a-page");
            layout.goToRow(2);
            layout.setReviewCardsOpen(["name"], true);
            layout.setAddEntry({ add: () => undefined, getDisabledReason: () => undefined });

            layout.reset();

            expect([layout.layout, layout.stepIndex, layout.instance, layout.rowIndex, layout.reviewCards.size, layout.addEntry]).toEqual(["wizard", 0, undefined, 0, 0, undefined]);
        });
    });

    describe("what takes over a list's Add", () => {
        it("is held as the host sets it, saying so only when it changes, and cleared", async () => {
            const { layout } = await setup();
            const addEntry = { add: () => undefined, getDisabledReason: () => undefined };
            const changed = vi.fn();
            layout.onChanged(changed);

            layout.setAddEntry(addEntry);
            layout.setAddEntry(addEntry);
            expect(layout.addEntry).toBe(addEntry);

            layout.setAddEntry(undefined);
            expect(layout.addEntry).toBeUndefined();
            expect(changed).toHaveBeenCalledTimes(2);
        });
    });

    describe("an entry's summary", () => {
        it("is what its page says it holds, and none when the page says nothing", async () => {
            const form = await addCitationPage(await createTestForm());
            const [first, second] = form.getPages();
            vi.spyOn(TestCitationPage.prototype, "getSummary").mockImplementation(function (this: PageModel) {
                return this.id === first.id ? "4-5-10 - Speeding" : undefined;
            });
            const { layout } = await setup(form);

            // the violator is shared, so its step comes first and the list second
            expect(listStep(layout.getSteps()[1]).instances.map(instance => [instance.pageId, instance.summary])).toEqual([[first.id, "4-5-10 - Speeding"], [second.id, undefined]]);
        });
    });

    describe("the answers on a step", () => {
        it("are each filled box's label and what it holds: an option's description, Yes for a tick, the text as typed", async () => {
            let form = await createTestForm();
            form = setFieldValue(form, violatorSection, violatorFields.firstName, "Dana");
            form = setFieldValue(form, chargeSection, chargeFields.offenseCode, { value: "1", description: "Speeding" });
            form = setFieldValue(form, chargeSection, chargeFields.isSpeedingRelated, true);
            const { layout } = await setup(form);
            const pageId = form.getPages()[0].id!;
            const step = (section: typeof violatorSection | typeof chargeSection): IWizardSectionStep => ({ kind: "section", pageId, section, title: section.title });

            expect(layout.getAnswers([step(violatorSection)])).toEqual([{ label: "First name", value: "DANA" }]);
            expect(layout.getAnswers([step(chargeSection)])).toEqual(expect.arrayContaining([{ label: "Speeding related", value: "Yes" }, { label: "Offense code", value: "Speeding" }]));
        });

        it("leave out empty and hidden boxes", async () => {
            const { layout, manager } = await setup();
            const pageId = manager.getFormController().form.getPages()[0].id!;

            expect(layout.getAnswers([{ kind: "section", pageId, section: linkSection, title: "Link" }, { kind: "section", pageId, section: nameSection, title: "Name" }])).toEqual([]);
        });

        it("name a collection's rows, numbered, beside their boxes", async () => {
            const form = setRowValue(await createRowsForm(), 1, rowFields.name, "Bo");
            const { layout } = await setup(form);

            expect(layout.getAnswers([{ kind: "section", pageId: form.getPages()[0].id!, section: rowsDefinition, title: "Rows" }])).toEqual([{ label: "Rows 2 · Name", value: "BO" }]);
        });

        it("are none for a step whose page is gone", async () => {
            const { layout } = await setup();

            expect(layout.getAnswers([{ kind: "section", pageId: "gone", section: nameSection, title: "Name" }])).toEqual([]);
        });
    });

    describe("the review's cards", () => {
        it("remember which the officer opened or closed, by key, keeping the rest as they were, and say so", async () => {
            const { layout } = await setup();
            const changed = vi.fn();
            layout.onChanged(changed);

            layout.setReviewCardsOpen(["a", "b"], true);
            layout.setReviewCardsOpen(["b"], false);

            expect([...layout.reviewCards]).toEqual([["a", true], ["b", false]]);
            expect(changed).toHaveBeenCalledTimes(2);
        });

        it("are held anew each time, so whoever reads them sees the change", async () => {
            const { layout } = await setup();
            const before = layout.reviewCards;

            layout.setReviewCardsOpen(["a"], true);

            expect(layout.reviewCards).not.toBe(before);
        });

        it("are forgotten when disposed", async () => {
            const { layout } = await setup();

            layout.setReviewCardsOpen(["a"], true);
            layout.dispose();

            expect(layout.reviewCards.size).toBe(0);
        });
    });

    describe("finding where something is shown", () => {
        /** A box's id on a page of the form, as a navigation names it. */
        function idOf(form: FormModel<any>, pageIndex: number, section: SectionDefinition<SectionModel>, field: FieldDefinition<FieldModel<TValueType>>): string {
            return form.getPages()[pageIndex].get<SectionModel>(section).get<FieldModel<TValueType>>(field).id!;
        }

        it("finds a box on its section's step", async () => {
            const { layout, manager } = await setup();
            const form = manager.getFormController().form;

            expect(layout.locate({ fieldId: idOf(form, 0, addressSection, addressFields.street), pageId: form.getPages()[0].id! })).toEqual({ rowIndex: 0, stepIndex: 1 });
        });

        it("finds a shared section's box on its one step, whichever page the copy is on", async () => {
            const { layout, manager } = await setup(await addCitationPage(await createTestForm()));
            const form = manager.getFormController().form;

            expect(layout.locate({ fieldId: idOf(form, 1, violatorSection, violatorFields.firstName), pageId: form.getPages()[1].id! })).toEqual({ rowIndex: 0, stepIndex: 0 });
        });

        it("finds a box in a list on its entry's step", async () => {
            const { layout, manager } = await setup(await addCitationPage(await createTestForm()));
            const form = manager.getFormController().form;
            const second = form.getPages()[1].id!;

            expect(layout.locate({ fieldId: idOf(form, 1, chargeSection, chargeFields.offenseDescription), pageId: second })).toEqual({ instance: { pageId: second, stepIndex: 0 }, rowIndex: 0, stepIndex: 1 });
        });

        it("finds a page alone on its first step, even the second page of a pair, inside its entry", async () => {
            const { layout, manager } = await setup(await createLinkedForm([{ id: "u1", type: "Car" }, { id: "u2", type: "Van" }], [{ name: "Ann", unitId: "u1" }, { name: "Bo", unitId: "u2" }]));
            const form = manager.getFormController().form;
            const [, secondPerson] = form.getPagesFor(personPage);
            const [, secondUnit] = form.getPagesFor(unitPage);

            expect(layout.locate({ pageId: secondUnit.id! })).toEqual({ instance: { pageId: secondPerson.id!, stepIndex: 1 }, rowIndex: 0, stepIndex: 0 });
        });

        it("finds a row's box on its row", async () => {
            const { layout, manager } = await setup(await createRowsForm());
            const form = manager.getFormController().form;
            const row = form.getPages()[0].get<SectionCollection<SectionModel>>(rowsDefinition).getSections<SectionModel>()[2];

            expect(layout.locate({ fieldId: row.get<FieldModel<TValueType>>(rowFields.name).id!, pageId: form.getPages()[0].id! })).toEqual({ rowIndex: 2, stepIndex: 1 });
        });

        it("finds nothing for a box no step shows, or one not on the form", async () => {
            const { layout, manager } = await setup();
            const form = manager.getFormController().form;
            const pageId = form.getPages()[0].id!;

            expect(layout.locate({ fieldId: idOf(form, 0, linkSection, linkFields.unitId), pageId })).toBeUndefined();
            expect(layout.locate({ fieldId: "not-a-box", pageId })).toBeUndefined();
        });

        it("shows a box on its step, forgetting the review, and asks for the box to be focused until told it was", async () => {
            const { layout, manager } = await setup();
            const form = manager.getFormController().form;
            const fieldId = idOf(form, 0, addressSection, addressFields.street);
            layout.openFromReview({ rowIndex: 0, stepIndex: 0 });

            layout.showTarget({ fieldId, pageId: form.getPages()[0].id! });
            expect([layout.stepIndex, layout.isFromReview, layout.focusFieldId]).toEqual([1, false, fieldId]);

            const changed = vi.fn();
            layout.onChanged(changed);
            layout.clearFocus();
            layout.clearFocus();
            expect(layout.focusFieldId).toBeUndefined();
            expect(changed).toHaveBeenCalledOnce();
        });

        it("moves nowhere for a box no step shows", async () => {
            const { layout, manager } = await setup();
            const form = manager.getFormController().form;

            layout.showTarget({ fieldId: idOf(form, 0, linkSection, linkFields.unitId), pageId: form.getPages()[0].id! });

            expect([layout.stepIndex, layout.focusFieldId]).toEqual([0, undefined]);
        });
    });

    describe("a step opened from the review", () => {
        it("opens the step, or a step of an entry of a list, remembering to come back", async () => {
            const { layout } = await setup();

            layout.openFromReview({ rowIndex: 0, stepIndex: 1 });
            expect([layout.stepIndex, layout.instance, layout.isFromReview]).toEqual([1, undefined, true]);

            layout.openFromReview({ instance: { pageId: "a-page", stepIndex: 1 }, rowIndex: 0, stepIndex: 0 });
            expect([layout.stepIndex, layout.instance, layout.isFromReview]).toEqual([0, { pageId: "a-page", stepIndex: 1 }, true]);
        });

        it("keeps remembering while an entry is walked", async () => {
            const { layout } = await setup();
            layout.openFromReview({ instance: { pageId: "a-page", stepIndex: 0 }, rowIndex: 0, stepIndex: 0 });

            layout.editInstance("a-page", 1);

            expect(layout.isFromReview).toBe(true);
        });

        it("goes back to the review, the last step, forgetting it came from there", async () => {
            const { layout } = await setup();
            layout.openFromReview({ rowIndex: 0, stepIndex: 0 });

            layout.backToReview();

            expect([layout.stepIndex, layout.isFromReview]).toEqual([2, false]);
            expect(layout.getSteps()[2].kind).toBe("review");
        });

        it("forgets on an ordinary move, even to the step showing, and when disposed", async () => {
            const { layout } = await setup();

            layout.openFromReview({ rowIndex: 0, stepIndex: 1 });
            layout.goToStep(1);
            expect(layout.isFromReview).toBe(false);

            layout.openFromReview({ rowIndex: 0, stepIndex: 1 });
            layout.dispose();
            expect(layout.isFromReview).toBe(false);
        });
    });

    describe("the row showing on a collection's step", () => {
        it("moves as told, saying so only when it moves", async () => {
            const { layout } = await setup();
            const changed = vi.fn();
            layout.onChanged(changed);

            layout.goToRow(2);
            layout.goToRow(2);

            expect(layout.rowIndex).toBe(2);
            expect(changed).toHaveBeenCalledOnce();
        });

        it("goes back to the first whenever the step changes, and when disposed", async () => {
            const { layout } = await setup();
            const reset = (move: () => void) => {
                layout.editInstance("a-page");
                layout.goToRow(2);
                move();
                return layout.rowIndex;
            };

            expect([
                reset(() => layout.goToStep(1)),
                reset(() => layout.editInstance("a-page", 1)),
                reset(() => layout.closeInstance()),
                reset(() => layout.dispose())
            ]).toEqual([0, 0, 0, 0]);
        });

        it("stays where it is when the wizard goes to the step already showing", async () => {
            const { layout } = await setup();
            layout.goToStep(1);
            layout.goToRow(2);
            const changed = vi.fn();
            layout.onChanged(changed);

            layout.goToStep(1);

            expect(layout.rowIndex).toBe(2);
            expect(changed).not.toHaveBeenCalled();
        });
    });

    describe("an entry of a list", () => {
        it("opens at its first step, or the one given, and says so", async () => {
            const { layout } = await setup();
            const changed = vi.fn();
            layout.onChanged(changed);

            layout.editInstance("a-page");
            expect(layout.instance).toEqual({ pageId: "a-page", stepIndex: 0 });

            layout.editInstance("a-page", 2);
            expect(layout.instance).toEqual({ pageId: "a-page", stepIndex: 2 });

            expect(changed).toHaveBeenCalledTimes(2);
        });

        it("closes back to its list, saying so only when one was open", async () => {
            const { layout } = await setup();
            layout.editInstance("a-page");
            const changed = vi.fn();
            layout.onChanged(changed);

            layout.closeInstance();
            layout.closeInstance();

            expect(layout.instance).toBeUndefined();
            expect(changed).toHaveBeenCalledOnce();
        });

        it("closes when the wizard goes to a step, even the one showing", async () => {
            const { layout } = await setup();
            layout.editInstance("a-page");

            layout.goToStep(0);

            expect(layout.instance).toBeUndefined();
        });
    });

    describe("what it reports", () => {
        /** A report's layout controller, with what its manager relays caught. */
        async function watched(form?: FormModel<any>) {
            const { layout, manager } = await setup(form);
            const reported: Array<unknown> = [];
            manager.onActivity(args => reported.push(args.activity));

            return { layout, reported };
        }

        /** The layout the host opens the report in is how it arrived. */
        it("reports nothing for the first layout, and each switch after it, either way", async () => {
            const { layout, reported } = await watched();

            layout.setLayout("paper");
            layout.setLayout("wizard");
            layout.setLayout("wizard");
            layout.setLayout("paper");

            expect(reported).toEqual([{ kind: "layout-changed", from: "paper", to: "wizard" }, { kind: "layout-changed", from: "wizard", to: "paper" }]);
        });

        /** The layout change says where the officer is; the next move is the first step. */
        it("reports each step moved to in the wizard, but not the one it opens on", async () => {
            const { layout, reported } = await watched();
            layout.setLayout("wizard");

            layout.goToStep(1);
            layout.goToStep(1);
            layout.goToStep(0);

            expect(reported).toEqual([{ kind: "step-focused", step: "Address" }, { kind: "step-focused", step: "Name" }]);
        });

        /** The step another report opens on is where it arrived, not a move; the officer's next move is. */
        it("reports nothing for the step a reset goes back to, and the next move after it", async () => {
            const { layout, reported } = await watched();
            layout.setLayout("wizard");
            layout.goToStep(1);
            reported.length = 0;

            layout.reset();
            layout.goToStep(1);

            expect(reported).toEqual([{ kind: "step-focused", step: "Address" }]);
        });

        it("reports nothing opening on the wizard, and nothing for steps on paper", async () => {
            const { layout, reported } = await watched();
            layout.setLayout("wizard");
            layout.setLayout("paper");
            reported.length = 0;

            layout.goToStep(1);

            expect(reported).toEqual([]);
        });

        it("names an entry and its step, and reports closing it back to its list", async () => {
            const form = await addCitationPage(await createTestForm());
            const { layout, reported } = await watched(form);
            layout.setLayout("wizard");
            const listIndex = layout.getSteps().findIndex(step => step.kind === "list");
            const list = listStep(layout.getSteps()[listIndex]);
            layout.goToStep(listIndex);
            reported.length = 0;

            layout.editInstance(list.instances[1].pageId);
            layout.closeInstance();

            expect(reported).toEqual([
                { kind: "step-focused", entry: list.instances[1].title, entryStep: list.instances[1].steps[0].title, step: list.title },
                { kind: "step-focused", step: list.title }
            ]);
        });

        it("reports nothing for a row of a collection, which is not a step", async () => {
            const { layout, reported } = await watched(await createRowsForm());
            layout.setLayout("wizard");

            layout.goToRow(1);

            expect(reported).toEqual([]);
        });
    });
});
