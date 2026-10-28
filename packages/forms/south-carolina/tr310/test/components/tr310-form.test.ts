import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext, PageModel } from "@forms/core";
import { IValueListService } from "@forms/value-lists";

import TR310Form from "../../src/components/tr310-form";
import { TR310FormModel } from "../../src/models/tr310-form";
import { ITR310Service } from "../../src/services";
import { createForm } from "../fixtures/form";
import { createTR310Service, createValueLists } from "../fixtures/mount";
import { getPageFieldIds } from "../fixtures/section";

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

/** Mounts the whole report over a real form controller, its coded boxes drawing on the real lists. */
async function mount() {
    const controllers = new ControllerManager();
    controllers.loadForm(await createForm());

    const valueLists = createValueLists();
    const services = createServices(registration => {
        registration.registerInstance(ITR310Service, createTR310Service(valueLists));
        registration.registerInstance(IValueListService, valueLists);
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(TR310Form, {}))));
    await settle();

    const controller = controllers.getFormController<TR310FormModel>();

    return {
        controller,
        /** Shows the page under the tab, and answers which of the pages given is the one drawn. */
        show: async (title: string, pages: ReadonlyArray<PageModel>) => {
            act(() => Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).find(tab => tab.textContent === title)!.click());
            await settle();

            return pages.find(page => getPageFieldIds(page).some(id => document.getElementById(id)));
        },
        tabs: () => Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent)
    };
}

/** Every page of the form, to find which one is drawn. */
const allPages = (form: TR310FormModel): ReadonlyArray<PageModel> => [form.getCollisionPage(), ...form.getPersonPages(), ...form.getUnitPages(), form.getNarrativePage()];

describe("TR310Form", () => {
    /** Each section follows its own data, so typing in one leaves the rest of the page as it was drawn. */
    it("redraws only the section an edit is made in", async () => {
        const { controller } = await mount();
        const form = controller.form;
        const page = form.getCollisionPage();
        const route = page.getRouteSection();
        const drawn = (name: string) => boxRenders.get(name) ?? 0;
        const before = { routeName: drawn(route.getRouteName().name), officer: drawn(page.getCollisionOfficerSection().getOfficerName().name) };

        act(() => controller.getPageBinding(form.collisionPage, page.id!).getSection(page.routeSection).setValue(route.routeName, "Main Street"));

        expect(drawn(route.getRouteName().name)).toBeGreaterThan(before.routeName);
        expect(drawn(page.getCollisionOfficerSection().getOfficerName().name)).toBe(before.officer);
    });

    it("lays a new report out as collision, person, unit and narrative", async () => {
        const { controller, show, tabs } = await mount();
        const form = controller.form;

        expect(tabs()).toEqual(["Page 1", "Page 2", "Page 3", "Page 4"]);
        expect(await show("Page 1", allPages(form))).toBe(form.getCollisionPage());
        expect(await show("Page 2", allPages(form))).toBe(form.getPersonPages()[0]);
        expect(await show("Page 3", allPages(form))).toBe(form.getUnitPages()[0]);
        expect(await show("Page 4", allPages(form))).toBe(form.getNarrativePage());
    });

    /** A person and their unit are added together, and print side by side: each person, then their unit. */
    it("weaves each person page with its unit page", async () => {
        const { controller, show, tabs } = await mount();

        await act(() => controller.addPage(controller.form.personPage));
        const form = controller.form;
        const [firstPerson, secondPerson] = form.getPersonPages();
        const [firstUnit, secondUnit] = form.getUnitPages();

        expect(tabs()).toHaveLength(6);
        expect(await show("Page 2", allPages(form))).toBe(firstPerson);
        expect(await show("Page 3", allPages(form))).toBe(firstUnit);
        expect(await show("Page 4", allPages(form))).toBe(secondPerson);
        expect(await show("Page 5", allPages(form))).toBe(secondUnit);
    });
});
