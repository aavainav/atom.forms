// @vitest-environment jsdom
import { act, createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mount as mountElement, settle } from "@common/testing";

import FPageCollection from "../../src/components/page-collection/page-collection";
import { ActivityEventArgs } from "../../src/controllers/controller-activity";
import { IControllerManager, ControllerManager } from "../../src/controllers/controller-manager";
import { IPageBinding } from "../../src/controllers/form-controller";
import { ILayoutController } from "../../src/controllers/layout-controller";
import { INavigationController } from "../../src/controllers/navigation-controller";
import { IPrintController, IPrintState } from "../../src/controllers/print-controller";
import { ControllerManagerContext } from "../../src/hooks/use-controller-manager";
import { DefinitionFactory } from "../../src/models/definition-factory";
import { FormMode, FormModel, FormStatus } from "../../src/models/form";
import { FieldModel, TValueType } from "../../src/models/field";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { PageDefinition } from "../../src/models/page-definition";
import { StringFieldModel } from "../../src/models/string-field";
import { Rule } from "../../src/validation/rule";
import { RuleCollection } from "../../src/validation/rule-collection";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";
import { RequiredFieldRule } from "../../src/validation/rules/required-field-rule";
import { addCitationPage, chargeFields, chargeSection, citationPage, createTestForm, setFieldValue, TestCitationForm } from "../fixtures/citation-form";
import { createLinkedForm, personFields, personPage, personSection, unitFields, unitPage, LinkedTestForm } from "../fixtures/linked-form";
import { createLockingForm, lockingPage, LockingCitationForm, LockingPage, OwnChargeSection } from "../fixtures/locking-form";

/** A citation whose repeating page shares no section, so locking its later pages closes nothing there. */
class UnsharedCitationForm extends LockingCitationForm { }
const unsharedPage = DefinitionFactory.page("charge", DefinitionFactory.form("test-unshared-citation", UnsharedCitationForm, {}), LockingPage, { isRepeating: true });
DefinitionFactory.section("charge", unsharedPage, OwnChargeSection);

/** A print the page collection is asked to render: any copy will do, printed at a known time for its copy line. */
const printState: IPrintState = { copyId: "fake-copy", copyName: "Fake copy", layout: "top-down", printedAt: new Date(2026, 11, 12, 14, 5), redacts: [] };

/** The add button beneath the page showing, if it offers one. */
function addButton(container: HTMLElement): HTMLButtonElement | null {
    return container.querySelector<HTMLButtonElement>(".f-page-bar__add");
}

/** The delete button beneath the page showing, if it offers one. */
function deleteButton(container: HTMLElement): HTMLButtonElement | null {
    return container.querySelector<HTMLButtonElement>(".f-page-bar__delete");
}

interface IMountOptions {
    readonly form?: TestCitationForm;
    readonly mode?: FormMode;
    readonly status?: FormStatus;
    readonly watermark?: string;
}

/** Mounts the page collection over a real form and controllers, each page rendering its own id so a test can tell which is showing. */
async function mount(options: IMountOptions = {}) {
    const { mode = "editable", status } = options;
    let form = options.form ?? await createTestForm();

    if (status) {
        form = form.setStatus(status);
    }

    if (mode !== "editable") {
        form = form.setMode(mode);
    }

    const controllers: IControllerManager = new ControllerManager();
    controllers.loadForm(form);
    let pageRenders = 0;

    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(FPageCollection, {
        watermark: options.watermark,
        groups: [{
            pageDefinition: citationPage,
            children: binding => {
                pageRenders += 1;
                return createElement("div", { className: "page-body", "data-page": binding.pageId }, `Content of ${binding.pageId}`);
            }
        }]
    })));

    return {
        container,
        controllers,
        pageRenders: () => pageRenders,
        pageIds: () => controllers.getFormController().form.getPages().map(page => page.id!),
        showing: () => container.querySelector<HTMLElement>(".page-body")?.getAttribute("data-page"),
        tabs: () => Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent),
        tab: (title: string) => Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).find(tab => tab.textContent === title)!
    };
}

beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
});

describe("FPageCollection", () => {
    describe("what redraws it", () => {
        it("redraws no page for an edit inside one", async () => {
            const { controllers, pageIds, pageRenders } = await mount();
            const binding = controllers.getFormController().getPageBinding(citationPage, pageIds()[0]);
            const before = pageRenders();

            act(() => binding.getSection(chargeSection).setValue(chargeFields.offenseDescription, "Speeding"));

            expect(pageRenders()).toBe(before);
        });

        it("redraws for a page added", async () => {
            const { controllers, pageRenders, tabs } = await mount();
            const before = pageRenders();

            await act(() => controllers.getFormController().addPage(citationPage));

            expect(pageRenders()).toBeGreaterThan(before);
            expect(tabs()).toEqual(["Citation 1", "Citation 2"]);
        });

        it("redraws when the form stops being editable, taking add and delete away", async () => {
            const { container, controllers } = await mount({ form: await addCitationPage(await createTestForm()) });

            act(() => controllers.getFormController().update({ update: form => form.setMode("viewable") }));

            expect(deleteButton(container)).toBeNull();
            expect(addButton(container)).toBeNull();
        });
    });

    describe("the tabs", () => {
        it("names each tab by its page, numbered among the pages of its kind", async () => {
            const form = await addCitationPage(await createTestForm());

            expect((await mount({ form })).tabs()).toEqual(["Citation 1", "Citation 2"]);
        });

        it("leaves a page unnumbered while it is the only one of its kind", async () => {
            expect((await mount()).tabs()).toEqual(["Citation"]);
        });

        it("shows the first page to begin with", async () => {
            const { pageIds, showing } = await mount({ form: await addCitationPage(await createTestForm()) });

            expect(showing()).toBe(pageIds()[0]);
        });

        it("shows only the page whose tab was selected", async () => {
            const { container, pageIds, showing, tab } = await mount({ form: await addCitationPage(await createTestForm()) });

            act(() => tab("Citation 2").click());

            expect(showing()).toBe(pageIds()[1]);
            expect(container.querySelectorAll(".page-body")).toHaveLength(1);
        });
    });

    describe("each page's check", () => {
        /** Checks the form against the rules given, as Validate does. */
        function check(controllers: IControllerManager, ...rules: Array<Rule>): void {
            act(() => controllers.getRulesController(new RuleCollection(rules)).validate());
        }

        /** Each tab's mark, as its colour and what a screen reader hears; empty for a tab with none. */
        function marks(container: HTMLElement): Array<string> {
            return Array.from(container.querySelectorAll(".nav-link")).map(tab => {
                const badge = tab.querySelector(".badge");
                if (!badge) {
                    return "";
                }

                const variant = ["danger", "warning", "success"].find(name => badge.classList.contains(`text-bg-${name}`));
                return `${variant}: ${badge.textContent!.trim()}`;
            });
        }

        it("marks no tab before the report is checked", async () => {
            const { container } = await mount({ form: await addCitationPage(await createTestForm()) });

            expect(marks(container)).toEqual(["", ""]);
        });

        it("marks each tab with what the check found on its page: its errors, else its warnings, else a tick", async () => {
            let form = await addCitationPage(await addCitationPage(await createTestForm()));
            form = setFieldValue(form, chargeSection, chargeFields.offenseDescription, "Speeding", 0);
            form = setFieldValue(form, chargeSection, chargeFields.offenseDescription, "Speeding", 2);
            form = setFieldValue(form, chargeSection, chargeFields.offenseCode, { value: "1", description: "Speeding" }, 2);
            form = setFieldValue(form, chargeSection, chargeFields.fineAmount, 50, 2);
            const { container, controllers } = await mount({ form });

            check(controllers,
                new RequiredFieldRule(chargeFields.offenseDescription),
                new RequiredFieldRule(chargeFields.offenseCode, undefined, RuleIssueSeverity.warning),
                new RequiredFieldRule(chargeFields.fineAmount, undefined, RuleIssueSeverity.warning));

            expect(marks(container)).toEqual(["warning: 2 warnings", "danger: 1 error", "success: no issues"]);
            expect(container.querySelectorAll(".badge .bi-check-lg")).toHaveLength(1);
        });

        it("leaves a page added since the check unmarked, as nothing has checked it", async () => {
            const { container, controllers } = await mount();

            check(controllers);
            act(() => addButton(container)!.click());
            await settle();

            expect(marks(container)).toEqual(["success: no issues", ""]);
        });

        /** Another report comes into the manager, which nothing has checked. */
        it("takes the marks away when the rules are reset", async () => {
            const { container, controllers } = await mount();

            check(controllers);
            act(() => controllers.getRulesController().reset());

            expect(marks(container)).toEqual([""]);
        });

        it.each(["viewable", "reviewable"] as const)("marks no tab while the form is %s", async (mode) => {
            const { container, controllers } = await mount({ form: await addCitationPage(await createTestForm()), mode });

            check(controllers, new RequiredFieldRule(chargeFields.offenseDescription));

            expect(marks(container)).toEqual(["", ""]);
        });
    });

    describe("adding and deleting pages", () => {
        it("adds a page, and shows a tab for it, when the add page button is clicked", async () => {
            const { container, tabs } = await mount();

            act(() => addButton(container)!.click());
            await settle();

            expect(tabs()).toEqual(["Citation 1", "Citation 2"]);
        });

        /** The button sits at the foot of the page, so without this the officer is left where they were and the page seems never to have come. */
        it("shows the page added, gliding the tab strip into view", async () => {
            const { container, pageIds, showing } = await mount();

            act(() => addButton(container)!.click());
            await settle();

            expect(showing()).toBe(pageIds()[1]);
            expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(container.querySelector(".nav-tabs"));
            expect(Element.prototype.scrollIntoView).toHaveBeenLastCalledWith({ behavior: "smooth", block: "start" });
        });

        /** Whatever shows the user is told, through the manager, rather than the failure vanishing. */
        it("says why a page couldn't be added or removed", async () => {
            const { container, controllers } = await mount({ form: await addCitationPage(await createTestForm()) });
            const reported: Array<string> = [];
            controllers.onError(message => reported.push(message));
            const formController = controllers.getFormController();
            vi.spyOn(formController, "addPage").mockRejectedValue(new Error("The host is unreachable."));
            vi.spyOn(formController, "removePage").mockRejectedValue(new Error());

            act(() => addButton(container)!.click());
            // the first page is never removed, so the second is shown to remove it
            act(() => container.querySelectorAll<HTMLElement>(".nav-link")[1].click());
            act(() => deleteButton(container)!.click());
            await settle();

            expect(reported).toEqual(["The host is unreachable.", "The page could not be removed."]);
        });

        it("deletes the page showing when the delete button is clicked", async () => {
            const { container, controllers, pageIds, showing, tabs } = await mount({ form: await addCitationPage(await createTestForm()) });
            const [first, second] = pageIds();
            controllers.getFormController().setConfirmDeletePage(async () => true);

            act(() => container.querySelectorAll<HTMLElement>(".nav-link")[1].click());
            act(() => deleteButton(container)!.click());
            await settle();

            expect(pageIds()).toEqual([first]);
            expect(tabs()).toEqual(["Citation"]);
            expect(showing()).toBe(first);
            expect(pageIds()).not.toContain(second);
        });

        /** The officer stays near where they were working, rather than being sent back to the start of the form. */
        it("shows the page before the one deleted, not the first", async () => {
            const { container, controllers, pageIds, showing } = await mount({ form: await addCitationPage(await addCitationPage(await createTestForm())) });
            const [, second] = pageIds();
            controllers.getFormController().setConfirmDeletePage(async () => true);

            act(() => container.querySelectorAll<HTMLElement>(".nav-link")[2].click());
            act(() => deleteButton(container)!.click());
            await settle();

            expect(showing()).toBe(second);
        });

        it("leaves the page showing when the delete is cancelled", async () => {
            const { container, controllers, pageIds, showing } = await mount({ form: await addCitationPage(await addCitationPage(await createTestForm())) });
            const [, , third] = pageIds();
            controllers.getFormController().setConfirmDeletePage(async () => false);

            act(() => container.querySelectorAll<HTMLElement>(".nav-link")[2].click());
            act(() => deleteButton(container)!.click());
            await settle();

            expect(showing()).toBe(third);
        });

        it("closes the first page's delete, saying why, since a form always keeps one", async () => {
            const { container } = await mount();
            const remove = deleteButton(container)!;

            expect(remove.disabled).toBe(true);
            expect(remove.closest("[data-bs-toggle='tooltip']")!.getAttribute("data-bs-original-title")).toBe("The first page can't be removed");
        });

        it("offers neither once the form is no longer editable", async () => {
            const { container } = await mount({ mode: "viewable" });

            expect(deleteButton(container)).toBeNull();
            expect(addButton(container)).toBeNull();
        });

        it("closes both while the form has locked its set of pages, saying why, though it is still editable", async () => {
            const { container } = await mount({ form: (await createTestForm()).lockPageSet(citationPage) });
            const add = addButton(container)!;

            expect(deleteButton(container)!.disabled).toBe(true);
            expect(add.disabled).toBe(true);
            expect(add.closest("[data-bs-toggle='tooltip']")!.getAttribute("data-bs-original-title")).toBe("These pages are locked");
        });

        it("offers both while the form is editable", async () => {
            const { container } = await mount();

            expect(deleteButton(container)).not.toBeNull();
            expect(addButton(container)).not.toBeNull();
        });

        /** The tab strip may be scrolled out of sight, so each button says which page it means. */
        it("names its buttons by the page: the one showing to remove, its kind to add", async () => {
            const { container } = await mount({ form: await addCitationPage(await createTestForm()) });

            act(() => container.querySelectorAll<HTMLElement>(".nav-link")[1].click());

            expect([deleteButton(container)!.textContent, addButton(container)!.textContent]).toEqual(["Remove Citation 2", "Add Citation"]);
        });
    });

    describe("where each page falls", () => {
        /** What the bar beneath the page showing says of where it falls, if anything. */
        function position(container: HTMLElement): string | undefined {
            return container.querySelector(".f-page-bar__position")?.textContent ?? undefined;
        }

        it("says it beneath the page showing, by its name and place among the tabs", async () => {
            const { container } = await mount({ form: await addCitationPage(await createTestForm()) });

            act(() => container.querySelectorAll<HTMLElement>(".nav-link")[1].click());

            expect(position(container)).toBe("Citation 2 · Page 2 of 2");
        });

        it("says nothing of a page that is the form's only one", async () => {
            const { container } = await mount();

            expect(position(container)).toBeUndefined();
        });

        /** The buttons go with editing; where the page falls does not. */
        it("still says it once the form can't be edited", async () => {
            const { container } = await mount({ form: await addCitationPage(await createTestForm()), mode: "viewable" });

            expect(position(container)).toBe("Citation 1 · Page 1 of 2");
            expect(container.querySelector(".f-page-bar button")).toBeNull();
        });
    });

    describe("a locked page's note", () => {
        /** Mounts the form with a second page of the kind added, and shows that page. */
        async function mountSecondPage(form: FormModel<any>, pageDefinition: PageDefinition): Promise<HTMLElement> {
            const controllers: IControllerManager = new ControllerManager();
            controllers.loadForm(form.addPage(await pageDefinition.createPage().initialize(), pageDefinition));

            const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(FPageCollection, {
                groups: [{ pageDefinition, children: (binding: IPageBinding<PageModel>) => createElement("div", { className: "page-body", "data-page": binding.pageId }) }]
            })));

            act(() => container.querySelectorAll<HTMLElement>(".nav-link")[1].click());
            return container;
        }

        /** What the note above the page showing says, if there is one. */
        function note(container: HTMLElement): string | undefined {
            return container.querySelector(".f-page-note")?.textContent?.trim();
        }

        it("says on a citation's later page where its shared sections are changed", async () => {
            const container = await mountSecondPage(await createLockingForm(), lockingPage);

            expect(note(container)).toBe("Shared sections can only be changed on Charge 1.");
        });

        it("goes to that page from the note, which says nothing there", async () => {
            const container = await mountSecondPage(await createLockingForm(), lockingPage);

            act(() => container.querySelector<HTMLElement>(".f-page-note__link")!.click());

            expect(container.querySelector(".nav-link.active")!.textContent).toBe("Charge 1");
            expect(note(container)).toBeUndefined();
        });

        it("says nothing once the form can't be edited, as every box is closed then", async () => {
            expect(note(await mountSecondPage((await createLockingForm()).setMode("viewable"), lockingPage))).toBeUndefined();
        });

        it("says nothing where the host keeps a citation's later pages open", async () => {
            expect(note(await mountSecondPage((await createLockingForm()).applySettings({ lockAdditionalPages: false }).form, lockingPage))).toBeUndefined();
        });

        it("says nothing on a locked page that shares no section, as nothing is closed there", async () => {
            expect(note(await mountSecondPage(await new UnsharedCitationForm().initialize(), unsharedPage))).toBeUndefined();
        });
    });

    describe("the watermark", () => {
        it("carries none while the form is editable, whatever its status", async () => {
            expect((await mount({ status: "draft" })).container.querySelector(".f-watermark")).toBeNull();
        });

        it("carries none while the form is being reviewed, whatever its status", async () => {
            expect((await mount({ mode: "reviewable", status: "inReview" })).container.querySelector(".f-watermark")).toBeNull();
        });

        it("stamps the status of a form that can no longer be edited across its pages", async () => {
            const { container } = await mount({ mode: "viewable", status: "voided" });

            expect(container.querySelector(".f-watermark")!.textContent).toBe("VOID");
        });

        it("stamps nothing for a status that is the document itself", async () => {
            expect((await mount({ mode: "viewable", status: "issued" })).container.querySelector(".f-watermark")).toBeNull();
        });

        it("stamps the watermark it is given instead, even on a form that is still editable", async () => {
            const { container } = await mount({ mode: "viewable", status: "voided", watermark: "COPY" });

            expect(container.querySelector(".f-watermark")!.textContent).toBe("COPY");
        });
    });

    describe("navigating", () => {
        it("shows the page a navigation names, and focuses the field on it", async () => {
            const { controllers, pageIds, showing } = await mount({ form: await addCitationPage(await createTestForm()) });
            const field = document.createElement("input");
            field.id = "field-to-find";
            field.focus = vi.fn();
            document.body.append(field);

            act(() => controllers.getController<INavigationController>(INavigationController).goTo({ fieldId: "field-to-find", pageId: pageIds()[1] }));

            expect(showing()).toBe(pageIds()[1]);
            expect(field.focus).toHaveBeenCalledTimes(1);
            expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
        });

        it("keeps that page showing, and clears the navigation, once it has been acted on", async () => {
            const { controllers, pageIds, showing } = await mount({ form: await addCitationPage(await createTestForm()) });

            act(() => controllers.getController<INavigationController>(INavigationController).goTo({ fieldId: "missing", pageId: pageIds()[1] }));

            expect(controllers.getController<INavigationController>(INavigationController).target).toBeUndefined();
            expect(showing()).toBe(pageIds()[1]);
        });

        /** The strip scrolls sideways once it outgrows the page; jsdom lays nothing out, so the boxes are given. */
        it("scrolls the strip sideways to keep the tab showing in view", async () => {
            const { container, controllers, pageIds } = await mount({ form: await addCitationPage(await createTestForm()) });
            const strip = container.querySelector<HTMLElement>(".nav-tabs")!;
            vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
                // the strip shows 0 to 100; the second tab sits at 150 to 200
                return (this === strip ? { left: 0, right: 100 } : { left: 150, right: 200 }) as DOMRect;
            });

            act(() => controllers.getController<INavigationController>(INavigationController).goTo({ pageId: pageIds()[1] }));

            expect(strip.scrollLeft).toBe(100);
        });

        /** Its widths are given, since jsdom lays nothing out. */
        function sizeStrip(strip: HTMLElement, scrollWidth: number, clientWidth: number): void {
            Object.defineProperty(strip, "scrollWidth", { configurable: true, value: scrollWidth });
            Object.defineProperty(strip, "clientWidth", { configurable: true, value: clientWidth });
        }

        it("scrolls the strip sideways with the wheel while it overflows, and keeps the page from scrolling", async () => {
            const { container } = await mount();
            const strip = container.querySelector<HTMLElement>(".nav-tabs")!;
            sizeStrip(strip, 500, 100);

            const wheel = new WheelEvent("wheel", { cancelable: true, deltaY: 40 });
            strip.dispatchEvent(wheel);

            expect(strip.scrollLeft).toBe(40);
            expect(wheel.defaultPrevented).toBe(true);
        });

        it("leaves the wheel to the page while the strip fits, or when it is turned sideways", async () => {
            const { container } = await mount();
            const strip = container.querySelector<HTMLElement>(".nav-tabs")!;

            sizeStrip(strip, 100, 100);
            const fitting = new WheelEvent("wheel", { cancelable: true, deltaY: 40 });
            strip.dispatchEvent(fitting);

            sizeStrip(strip, 500, 100);
            const sideways = new WheelEvent("wheel", { cancelable: true, deltaX: 40, deltaY: 10 });
            strip.dispatchEvent(sideways);

            expect([fitting.defaultPrevented, sideways.defaultPrevented]).toEqual([false, false]);
            expect(strip.scrollLeft).toBe(0);
        });

        it("shows a page named without a field, focusing nothing", async () => {
            const { controllers, pageIds, showing } = await mount({ form: await addCitationPage(await createTestForm()) });
            const scrolled = vi.mocked(Element.prototype.scrollIntoView).mock.calls.length;

            act(() => controllers.getController<INavigationController>(INavigationController).goTo({ pageId: pageIds()[1] }));

            expect(showing()).toBe(pageIds()[1]);
            expect(vi.mocked(Element.prototype.scrollIntoView).mock.calls.length).toBe(scrolled);
        });
    });

    describe("reporting the page showing", () => {
        it("says which page is showing, as it starts out and as another is selected", async () => {
            const { controllers, pageIds, tab } = await mount({ form: await addCitationPage(await createTestForm()) });
            const navigation = controllers.getController<INavigationController>(INavigationController);

            expect(navigation.activePageId).toBe(pageIds()[0]);

            act(() => tab("Citation 2").click());

            expect(navigation.activePageId).toBe(pageIds()[1]);
        });

        it("reports the order its tabs show in, and again once a page is added", async () => {
            const { container, controllers, pageIds } = await mount();

            expect(controllers.getController<INavigationController>(INavigationController).pageIds).toEqual(pageIds());

            act(() => addButton(container)!.click());
            await settle();

            expect(controllers.getController<INavigationController>(INavigationController).pageIds).toEqual(pageIds());
            expect(pageIds()).toHaveLength(2);
        });

        it("reports a page coming into view, naming it, as another tab is selected", async () => {
            const { controllers, tab } = await mount({ form: await addCitationPage(await createTestForm()) });
            const reported: Array<ActivityEventArgs> = [];
            controllers.onActivity(args => reported.push(args));

            act(() => tab("Citation 2").click());
            act(() => tab("Citation 1").click());

            expect(reported).toEqual([
                { activity: { kind: "page-focused", page: "citation", pageOrdinal: 1 } },
                { activity: { kind: "page-focused", page: "citation", pageOrdinal: 0 } }
            ]);
        });

        it("reports nothing for the first page of a different form loaded into the same manager", async () => {
            const { controllers } = await mount({ form: await addCitationPage(await createTestForm()) });
            const next = await createTestForm();
            const reported: Array<ActivityEventArgs> = [];
            controllers.onActivity(args => reported.push(args));

            act(() => controllers.getFormController().setForm(next));

            expect(reported).toEqual([]);
        });

        it("reports nothing as a print takes the tabs away and gives them back", async () => {
            const { controllers } = await mount({ form: await addCitationPage(await createTestForm()) });
            const reported: Array<ActivityEventArgs> = [];
            controllers.onActivity(args => reported.push(args));

            act(() => controllers.getController<IPrintController>(IPrintController).begin(printState));
            act(() => controllers.getController<IPrintController>(IPrintController).end());

            expect(reported).toEqual([]);
        });

        it("says no page is showing while the form is printing", async () => {
            const { controllers } = await mount();

            act(() => controllers.getController<IPrintController>(IPrintController).begin(printState));

            expect(controllers.getController<INavigationController>(INavigationController).activePageId).toBeUndefined();
        });
    });

    describe("the wizard layout", () => {
        it("draws the report a section at a time in place of the tabs", async () => {
            const { container, controllers } = await mount();

            act(() => controllers.getController<ILayoutController>(ILayoutController).setLayout("wizard"));

            expect(container.querySelector(".f-wizard")).not.toBeNull();
            expect(container.querySelector(".nav-tabs")).toBeNull();
        });

        /** The validation panel, and putting the officer back where they were, both go to a box by its page and id. */
        it("takes the officer to a box on its own step, and puts them in it", async () => {
            const { controllers, pageIds } = await mount({ form: await addCitationPage(await createTestForm()) });
            act(() => controllers.getController<ILayoutController>(ILayoutController).setLayout("wizard"));
            const second = pageIds()[1];
            const fieldId = controllers.getFormController().form.getPages()[1].get<SectionModel>(chargeSection).get<FieldModel<TValueType>>(chargeFields.offenseDescription).id!;
            const box = document.createElement("input");
            box.id = fieldId;
            document.body.append(box);

            act(() => controllers.getController<INavigationController>(INavigationController).goTo({ fieldId, pageId: second }));

            const layout = controllers.getController<ILayoutController>(ILayoutController);
            expect([layout.stepIndex, layout.instance]).toEqual([1, { pageId: second, stepIndex: 0 }]);
            expect(document.activeElement).toBe(box);
            expect(controllers.getController<INavigationController>(INavigationController).target).toBeUndefined();
            box.remove();
        });

        it("still prints on paper", async () => {
            const { container, controllers } = await mount();

            act(() => {
                controllers.getController<ILayoutController>(ILayoutController).setLayout("wizard");
                controllers.getController<IPrintController>(IPrintController).begin(printState);
            });

            expect(container.querySelector(".f-print")).not.toBeNull();
            expect(container.querySelector(".f-wizard")).toBeNull();
        });
    });

    describe("printing", () => {
        /** Each printed page's copy line, part by part. */
        function copyLines(container: HTMLElement): Array<Array<string>> {
            return Array.from(container.querySelectorAll(".f-print__page > .f-print__copy-line")).map(line => Array.from(line.children).map(part => part.textContent ?? ""));
        }

        it("lays every page out flat, without tabs or the bar beneath each page", async () => {
            const { container, controllers } = await mount({ form: await addCitationPage(await createTestForm()) });

            act(() => controllers.getController<IPrintController>(IPrintController).begin(printState));

            expect(container.querySelector(".f-print.f-print--top-down")).not.toBeNull();
            expect(container.querySelectorAll(".page-body")).toHaveLength(2);
            expect(container.querySelector(".nav-tabs")).toBeNull();
            expect(deleteButton(container)).toBeNull();
            expect(addButton(container)).toBeNull();
            expect(container.querySelector(".f-page-bar")).toBeNull();
        });

        /** A sheet that comes loose still says which copy it is from, where it falls in it and when it was printed. */
        it("puts a copy line under each page, counting the pages across the copy", async () => {
            const { container, controllers } = await mount({ form: await addCitationPage(await createTestForm()) });

            act(() => controllers.getController<IPrintController>(IPrintController).begin(printState));

            expect(copyLines(container)).toEqual([
                ["Fake copy", "Page 1 of 2", "Printed 12/12/2026 1405"],
                ["Fake copy", "Page 2 of 2", "Printed 12/12/2026 1405"]
            ]);
            expect(container.querySelector(".f-print__copy-line > .f-print__copy-name")!.textContent).toBe("Fake copy");
        });

        it("puts the report's number on the line, in the form's own words", async () => {
            vi.spyOn(TestCitationForm.prototype, "getReportNumber").mockReturnValue("2026-0001");
            const { container, controllers } = await mount();

            act(() => controllers.getController<IPrintController>(IPrintController).begin(printState));

            expect(copyLines(container)).toEqual([["Fake copy", "Report number 2026-0001", "Page 1 of 1", "Printed 12/12/2026 1405"]]);
        });

        /** A print is for paper, so it is the day theme even while the screen is at night. */
        it("pins the print layout to the light colour mode", async () => {
            const { container, controllers } = await mount();

            act(() => controllers.getController<IPrintController>(IPrintController).begin(printState));

            expect(container.querySelector(".f-print")!.getAttribute("data-bs-theme")).toBe("light");
        });

        it("lays the pages out the way the print asks", async () => {
            const { container, controllers } = await mount();

            act(() => controllers.getController<IPrintController>(IPrintController).begin({ ...printState, layout: "side-by-side" }));

            expect(container.querySelector(".f-print--side-by-side")).not.toBeNull();
        });

        it("prints only the pages the print names, by the name of their definition", async () => {
            const { container, controllers } = await mount({ form: await addCitationPage(await createTestForm()) });

            act(() => controllers.getController<IPrintController>(IPrintController).begin({ ...printState, pageNames: ["citation"] }));
            expect(container.querySelectorAll(".page-body")).toHaveLength(2);

            act(() => controllers.getController<IPrintController>(IPrintController).begin({ ...printState, pageNames: ["no-such-page"] }));
            expect(container.querySelectorAll(".page-body")).toHaveLength(0);
        });

        it("shrinks the pages by the scale the print measured, through a custom property", async () => {
            const { container, controllers } = await mount();

            act(() => controllers.getController<IPrintController>(IPrintController).begin({ ...printState, scale: 0.5 }));

            expect(container.querySelector<HTMLElement>(".f-print")!.style.getPropertyValue("--f-print-scale")).toBe("0.5");
        });

        it("leaves the pages at their natural size when no scale was measured", async () => {
            const { container, controllers } = await mount();

            act(() => controllers.getController<IPrintController>(IPrintController).begin(printState));

            expect(container.querySelector<HTMLElement>(".f-print")!.style.getPropertyValue("--f-print-scale")).toBe("");
        });

        it("goes back to the tabs when the print ends", async () => {
            const { container, controllers } = await mount();

            act(() => controllers.getController<IPrintController>(IPrintController).begin(printState));
            act(() => controllers.getController<IPrintController>(IPrintController).end());

            expect(container.querySelector(".f-print")).toBeNull();
            expect(container.querySelector(".nav-tabs")).not.toBeNull();
        });
    });

    describe("paired groups", () => {
        /** Two units, and three persons: one on each unit in the opposite order to the units, and one linked to no unit. */
        function crash() {
            return createLinkedForm(
                [{ id: "unit-a", type: "car" }, { id: "unit-b", type: "motorcycle" }],
                [{ name: "Dana", unitId: "unit-b" }, { name: "Alex", unitId: "unit-a" }, { name: "Sam", unitId: "" }]
            );
        }

        /** Mounts the given groups over the form, each page showing its person's name or its unit's type. */
        function mountGroups(form: LinkedTestForm, pageDefinitions: ReadonlyArray<PageDefinition>) {
            const controllers: IControllerManager = new ControllerManager();
            controllers.loadForm(form);

            const describePage = (binding: IPageBinding<PageModel>): string => {
                const page = controllers.getFormController().form.getPages().find(candidate => candidate.id === binding.pageId)!;
                const field = page.getDefinition<PageDefinition>() === personPage ? personFields.name : unitFields.unitType;
                return String(page.getFields<StringFieldModel>(field)[0].getValue());
            };

            const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(FPageCollection, {
                groups: pageDefinitions.map(pageDefinition => ({ pageDefinition, children: (binding: IPageBinding<PageModel>) => createElement("div", { className: "page-body" }, describePage(binding)) }))
            })));

            return { container, controllers };
        }

        /** What each tab shows, clicked in turn. */
        function strip(container: HTMLElement): Array<string> {
            return Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).map(tab => {
                act(() => tab.click());
                return container.querySelector(".page-body")!.textContent!;
            });
        }

        it("weaves each person with their own unit, by link rather than position", async () => {
            const { container } = mountGroups(await crash(), [personPage, unitPage]);

            expect(strip(container)).toEqual(["DANA", "MOTORCYCLE", "ALEX", "CAR", "SAM"]);
        });

        /** Each kind is numbered in its own order, so a unit listed out of step with its person keeps its own number. */
        it("numbers each paired page among its own kind", async () => {
            const { container } = mountGroups(await crash(), [personPage, unitPage]);

            expect(Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent)).toEqual(["Person 1", "Unit 2", "Person 2", "Unit 1", "Person 3"]);
        });

        it("weaves the pairs again when a person is linked to another unit", async () => {
            const { container, controllers } = mountGroups(await crash(), [personPage, unitPage]);
            const controller = controllers.getFormController();
            const dana = controller.form.getPagesFor(personPage)[0];

            act(() => controller.getPageBinding(personPage, dana.id!).getSection(personSection).setValue(personFields.unitId, ""));

            expect(strip(container)).toEqual(["DANA", "ALEX", "CAR", "SAM", "MOTORCYCLE"]);
        });

        it("leads with whichever paired group comes first", async () => {
            const { container } = mountGroups(await crash(), [unitPage, personPage]);

            expect(strip(container)).toEqual(["CAR", "ALEX", "MOTORCYCLE", "DANA", "SAM"]);
        });

        /** Left last, the unlinked person stays in sight for the link rule to flag. */
        it("puts a page linked to nothing after the pairs", async () => {
            const { container } = mountGroups(await crash(), [personPage, unitPage]);

            expect(strip(container).at(-1)).toBe("SAM");
        });

        it("shows the person added, the first page of the link, rather than their unit", async () => {
            const { container, controllers } = mountGroups(await crash(), [personPage, unitPage]);

            act(() => addButton(container)!.click());
            await settle();

            const added = controllers.getFormController().form.getPagesFor(personPage).at(-1)!;
            expect(controllers.getController<INavigationController>(INavigationController).activePageId).toBe(added.id);
        });

        /** Deleted from the unit, the pair goes all the same, and the pair before is shown from its start; a person linked to no unit falls back through the persons. */
        it("shows the person before a pair deleted, deleted from either page", async () => {
            // a pair holding the first person or the first unit is never deleted, so a third pair is the one to go
            const form = await createLinkedForm(
                [{ id: "unit-a", type: "car" }, { id: "unit-b", type: "motorcycle" }, { id: "unit-c", type: "truck" }],
                [{ name: "Dana", unitId: "unit-b" }, { name: "Alex", unitId: "unit-a" }, { name: "Kim", unitId: "unit-c" }, { name: "Sam", unitId: "" }]
            );
            const { container, controllers } = mountGroups(form, [personPage, unitPage]);
            controllers.getFormController().setConfirmDeletePage(async () => true);
            const showing = () => container.querySelector(".page-body")!.textContent;
            const deleteTab = async (title: string): Promise<void> => {
                act(() => Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).find(tab => tab.textContent === title)!.click());
                act(() => deleteButton(container)!.click());
                await settle();
            };

            // the woven strip is Dana, motorcycle, Alex, car, Kim, truck, Sam; Kim's truck is the third unit
            await deleteTab("Unit 3");
            expect(showing()).toBe("ALEX");

            // Sam, now the third person
            await deleteTab("Person 3");
            expect(showing()).toBe("ALEX");
        });

        it("prints the pairs woven the same way", async () => {
            const { container, controllers } = mountGroups(await crash(), [personPage, unitPage]);

            act(() => controllers.getController<IPrintController>(IPrintController).begin(printState));

            expect(Array.from(container.querySelectorAll(".page-body")).map(page => page.textContent)).toEqual(["DANA", "MOTORCYCLE", "ALEX", "CAR", "SAM"]);
        });

        /** A form without the link, or with only one end of it shown, lays its groups out one after another as before. */
        it("lays a paired group out on its own when its partner is not shown", async () => {
            const { container } = mountGroups(await crash(), [unitPage]);

            expect(strip(container)).toEqual(["CAR", "MOTORCYCLE"]);
        });

        /** Which of add and delete each tab offers, clicked in turn. */
        function offered(container: HTMLElement): Array<string> {
            return Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).map(tab => {
                act(() => tab.click());
                const add = addButton(container);
                const remove = deleteButton(container);
                const state = (button: HTMLButtonElement | null | undefined, name: string) => button ? (button.disabled ? `${name} (closed)` : name) : "";

                return [state(add, "add"), state(remove, "delete")].filter(Boolean).join(" ");
            });
        }

        it("offers add only on the leading group's pages, and delete on both, closed for a pair holding the first of either set", async () => {
            const { container } = mountGroups(await crash(), [personPage, unitPage]);

            expect(offered(container)).toEqual(["add delete (closed)", "delete (closed)", "add delete (closed)", "delete (closed)", "add delete"]);
        });

        it("offers add on whichever paired group leads", async () => {
            const { container } = mountGroups(await crash(), [unitPage, personPage]);

            expect(offered(container)).toEqual(["add delete (closed)", "delete (closed)", "add delete (closed)", "delete (closed)", "delete"]);
        });

        it("closes both on either group while one end of the pair is locked", async () => {
            const { container } = mountGroups((await crash()).lockPageSet(unitPage), [personPage, unitPage]);

            expect(offered(container)).toEqual(["add (closed) delete (closed)", "delete (closed)", "add (closed) delete (closed)", "delete (closed)", "add (closed) delete (closed)"]);
        });

        /** The place is the strip's, so a unit woven after its person counts from there. */
        it("counts a page's place along the woven strip", async () => {
            const { container } = mountGroups(await crash(), [personPage, unitPage]);

            act(() => Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).find(tab => tab.textContent === "Unit 1")!.click());

            expect(container.querySelector(".f-page-bar__position")!.textContent).toBe("Unit 1 · Page 4 of 5");
        });

        /** Adding either end of a pair adds both, so its add says so. */
        it("names both of a pair on its add, and the page showing on its delete", async () => {
            const { container } = mountGroups(await crash(), [personPage, unitPage]);

            act(() => Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).find(tab => tab.textContent === "Person 2")!.click());

            expect([deleteButton(container)!.textContent, addButton(container)!.textContent]).toEqual(["Remove Person 2", "Add Person and Unit"]);
        });

        it("adds a person and their unit together from the leading page", async () => {
            const { container } = mountGroups(await crash(), [personPage, unitPage]);

            act(() => addButton(container)!.click());
            await settle();

            expect(container.querySelectorAll(".nav-link")).toHaveLength(7);
        });
    });
});
