import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext, PageCollection, PageModel, SectionDefinition, SectionModel } from "@forms/core";

import S438Form from "../../src/components/s438-citation-form";
import { FrontPageModel } from "../../src/models/front-page/front-page";
import { S438FormModel } from "../../src/models/s438-form";
import { IS438CitationService } from "../../src/services";
import { createForm, createTrialForm } from "../fixtures/form";
import { getFieldIds } from "../fixtures/section";
import { createS438CitationService } from "../fixtures/service";

/** How many times each text box has been drawn, by its field's name. */
const boxRenders = vi.hoisted(() => new Map<string, number>());

// each text box counted as it is drawn, so a test can tell which sections an edit redrew
vi.mock("@forms/core", async importOriginal => {
    const core = await importOriginal<typeof import("@forms/core")>();
    const FTextField: typeof core.FTextField = props => {
        boxRenders.set(props.field.name, (boxRenders.get(props.field.name) ?? 0) + 1);
        return createElement(core.FTextField, props);
    };

    return { ...core, FTextField };
});

/** Mounts the whole form over a real form controller holding the form given. */
function mount(form: S438FormModel) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);

    const services = createServices(registration => registration.registerInstance(IS438CitationService, createS438CitationService()));
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(S438Form, {}))));

    return {
        container,
        controller: controllers.getFormController<S438FormModel>(),
        tab: (title: string) => Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).find(tab => tab.textContent === title)!,
        tabs: () => Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent)
    };
}

/** Whether the first page of the collection is the one drawn, told by its own field boxes being in the document; only the active tab's page is drawn. */
function isDrawn(pages: PageCollection): boolean {
    const page = pages.getFirstPage<PageModel>();

    return page.definition.children
        .filter(child => child instanceof SectionDefinition)
        .flatMap(definition => getFieldIds(page.get<SectionModel>(definition), definition))
        .some(id => document.getElementById(id) !== null);
}

describe("S438Form", () => {
    /** Each section follows its own data, so typing in one leaves the rest of the page as it was drawn. */
    it("redraws only the section an edit is made in", async () => {
        const { controller } = mount(await createForm());
        const form = controller.form;
        const page = form.getFrontPageCollection().getFirstPage<FrontPageModel>();
        const violator = page.getViolatorSection();
        const drawn = (name: string) => boxRenders.get(name) ?? 0;
        const before = { firstName: drawn(violator.getFirstName().name), officer: drawn(page.getArrestingOfficerSection().getOfficerName().name) };

        act(() => controller.getPageBinding(form.frontPage, page.id!).getSection(page.violatorSection).setValue(violator.firstName, "Dana"));

        expect(drawn(violator.getFirstName().name)).toBeGreaterThan(before.firstName);
        expect(drawn(page.getArrestingOfficerSection().getOfficerName().name)).toBe(before.officer);
    });

    it("lays a court citation out as its front page and then its notice page", async () => {
        const form = await createForm();
        const { tabs } = mount(form);

        expect(tabs()).toEqual(["Violation", "Notice Page"]);
        expect(isDrawn(form.getFrontPageCollection())).toBe(true);
    });

    it("lays a trial citation out as its trial page and then its notice page", async () => {
        const form = await createTrialForm();
        const { tabs } = mount(form);

        expect(tabs()).toEqual(["Violation", "Notice Page"]);
        expect(isDrawn(form.getTrialPageCollection())).toBe(true);
    });

    /** The wizard layout shows one marked section at a time; the front page's header holds only the printed title, so it goes unmarked. */
    it.each([["court", createForm, (form: S438FormModel) => form.getFrontPageCollection()], ["trial", createTrialForm, (form: S438FormModel) => form.getTrialPageCollection()]] as const)(
        "marks each section of a %s citation's page for the wizard layout", async (_, create, pages) => {
            const form = await create();
            const { container } = mount(form);
            const sections = pages(form).getFirstPage<PageModel>().definition.children.filter(child => child instanceof SectionDefinition);
            const marked = Array.from(container.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"));

            // the page draws them in its own order, which the wizard's steps don't follow
            expect(marked.filter(id => id !== null).sort()).toEqual(sections.filter(section => getFieldIds(pages(form).getFirstPage<PageModel>().get<SectionModel>(section), section).length).map(section => section.id).sort());
        });

    /** It sits between sections, so in the wizard it would show on every step. */
    it.each([["court", createForm], ["trial", createTrialForm]] as const)("keeps a %s citation's summons line to the paper layout", async (_, create) => {
        const { container } = mount(await create());
        const summons = Array.from(container.querySelectorAll("small")).find(small => small.textContent === "YOU ARE SUMMONED TO APPEAR BEFORE THE TRIAL COURT")!;

        expect(summons.closest(".f-show-in--paper")).not.toBeNull();
    });

    it("shows the notice when its tab is picked", async () => {
        const form = await createForm();
        const { container, tab } = mount(form);

        expect(container.textContent).not.toContain("NOTICE");

        act(() => tab("Notice Page").click());

        expect(container.querySelector("h6")?.textContent).toBe("NOTICE");
        expect(isDrawn(form.getFrontPageCollection())).toBe(false);
    });

    it("follows the form when it turns from court to trial", async () => {
        const { controller } = mount(await createForm());

        const trial = await controller.form.setCitationType("trial");
        act(() => controller.setForm(trial));

        expect(isDrawn(trial.getTrialPageCollection())).toBe(true);
    });
});
