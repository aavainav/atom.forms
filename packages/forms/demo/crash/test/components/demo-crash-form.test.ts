import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { fakeServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext, PageModel } from "@forms/core";

import DemoCrashForm from "../../src/components/demo-crash-form";
import { DemoCrashFormModel } from "../../src/models/demo-crash-form";
import { IDemoCrashService } from "../../src/services";
import { createForm } from "../fixtures/form";
import { createService, getPageFieldIds } from "../fixtures/section";

/** Mounts the whole report over a real form controller. */
async function mount() {
    const controllers = new ControllerManager();
    controllers.loadForm(await createForm());

    const { container } = mountElement(createElement(ServicesContext.Provider, { value: fakeServices([[IDemoCrashService, createService()]]) }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DemoCrashForm, {}))));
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
    it("lays a new report out as collision, person, unit and narrative", async () => {
        const { controller, show, tabs } = await mount();
        const form = controller.form;

        expect(tabs()).toEqual(["Page 1", "Page 2", "Page 3", "Page 4"]);
        expect(await show("Page 1", allPages(form))).toBe(form.getCollisionPage());
        expect(await show("Page 2", allPages(form))).toBe(form.getPersonPages()[0]);
        expect(await show("Page 3", allPages(form))).toBe(form.getUnitPages()[0]);
        expect(await show("Page 4", allPages(form))).toBe(form.getNarrativePage());
    });

    /** A person and their unit are added together, and sit side by side: each person, then their unit. */
    it("weaves each person page with its unit page", async () => {
        const { controller, show, tabs } = await mount();

        await act(() => controller.addPage(controller.form.personPage));
        const form = controller.form;

        expect(tabs()).toHaveLength(6);
        expect(await show("Page 4", allPages(form))).toBe(form.getPersonPages()[1]);
        expect(await show("Page 5", allPages(form))).toBe(form.getUnitPages()[1]);
    });
});
