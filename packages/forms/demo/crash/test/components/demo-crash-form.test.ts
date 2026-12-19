import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext, PageModel } from "@forms/core";
import { IValueListService } from "@forms/value-lists";

import DemoCrashForm from "../../src/components/demo-crash-form";
import { DemoCrashFormModel } from "../../src/models/demo-crash-form";
import { IDemoCrashService } from "../../src/services";
import { createForm } from "../fixtures/form";
import { getPageFieldIds } from "../fixtures/section";
import { createDemoCrashService, createValueLists } from "../fixtures/service";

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

/** Mounts the whole report over a real form controller. */
async function mount() {
    const controllers = new ControllerManager();
    controllers.loadForm(await createForm());

    const valueLists = createValueLists();
    const services = createServices(registration => {
        registration.registerInstance(IDemoCrashService, createDemoCrashService(valueLists));
        registration.registerInstance(IValueListService, valueLists);
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DemoCrashForm, {}))));
    await settle();

    return {
        controller: controllers.getFormController<DemoCrashFormModel>(),
        /** Shows the page under the tab, and answers which of the pages given is the one drawn. */
        show: async (title: string, pages: ReadonlyArray<PageModel>) => {
            act(() => Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).find(tab => tab.textContent === title)!.click());
            await settle();

            return pages.find(page => getPageFieldIds(page).some(id => document.getElementById(id)));
        },
        tabs: () => Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent)
    };
}

const allPages = (form: DemoCrashFormModel): ReadonlyArray<PageModel> => [form.getCollisionPage(), ...form.getPersonPages(), ...form.getUnitPages(), form.getNarrativePage()];

describe("DemoCrashForm", () => {
    /** Each section follows its own data, so typing in one leaves the rest of the page as it was drawn. */
    it("redraws only the section an edit is made in", async () => {
        const { controller } = await mount();
        const form = controller.form;
        const page = form.getCollisionPage();
        const collision = page.getCollisionSection();
        const drawn = (name: string) => boxRenders.get(name) ?? 0;
        const before = { location: drawn(collision.getLocation().name), officer: drawn(page.getOfficerSection().getOfficerName().name) };

        act(() => controller.getPageBinding(form.collisionPage, page.id!).getSection(page.collisionSection).setValue(collision.location, "Main Street"));

        expect(drawn(collision.getLocation().name)).toBeGreaterThan(before.location);
        expect(drawn(page.getOfficerSection().getOfficerName().name)).toBe(before.officer);
    });

    it("lays a new report out as collision, person, unit and narrative", async () => {
        const { controller, show, tabs } = await mount();
        const form = controller.form;

        expect(tabs()).toEqual(["Collision Page", "Person", "Unit", "Narrative Page"]);
        expect(await show("Collision Page", allPages(form))).toBe(form.getCollisionPage());
        expect(await show("Person", allPages(form))).toBe(form.getPersonPages()[0]);
        expect(await show("Unit", allPages(form))).toBe(form.getUnitPages()[0]);
        expect(await show("Narrative Page", allPages(form))).toBe(form.getNarrativePage());
    });

    /** A person and their unit are added together, and sit side by side: each person, then their unit. */
    it("weaves each person page with its unit page", async () => {
        const { controller, show, tabs } = await mount();

        await act(() => controller.addPage(controller.form.personPage));
        const form = controller.form;

        expect(tabs()).toHaveLength(6);
        expect(await show("Person 2", allPages(form))).toBe(form.getPersonPages()[1]);
        expect(await show("Unit 2", allPages(form))).toBe(form.getUnitPages()[1]);
    });
});
