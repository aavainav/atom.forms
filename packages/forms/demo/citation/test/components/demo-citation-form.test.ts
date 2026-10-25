import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { fakeServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext, PageModel } from "@forms/core";

import DemoCitationForm from "../../src/components/demo-citation-form";
import { DemoCitationFormModel } from "../../src/models/demo-citation-form";
import { IDemoCitationService } from "../../src/services";
import { createForm } from "../fixtures/form";
import { createService, getPageFieldIds } from "../fixtures/section";

/** Mounts the whole citation over a real form controller. */
async function mount() {
    const controllers = new ControllerManager();
    controllers.loadForm(await createForm());

    const { container } = mountElement(createElement(ServicesContext.Provider, { value: fakeServices([[IDemoCitationService, createService()]]) }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DemoCitationForm, {}))));
    await settle();

    return {
        controller: controllers.getFormController<DemoCitationFormModel>(),
        /** Shows the page under the tab, and answers which of the pages given is the one drawn. */
        show: async (title: string, pages: ReadonlyArray<PageModel>) => {
            act(() => Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).find(tab => tab.textContent === title)!.click());
            await settle();

            return pages.find(page => getPageFieldIds(page).some(id => document.getElementById(id)));
        },
        tabs: () => Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent)
    };
}

const allPages = (form: DemoCitationFormModel): ReadonlyArray<PageModel> => [...form.getCitationPages(), form.getNoticePage()];

describe("DemoCitationForm", () => {
    it("lays a new citation out as one citation page, then the notice", async () => {
        const { controller, show, tabs } = await mount();
        const form = controller.form;

        expect(tabs()).toEqual(["Page 1", "Page 2"]);
        expect(await show("Page 1", allPages(form))).toBe(form.getCitationPages()[0]);
        expect(await show("Page 2", allPages(form))).toBe(form.getNoticePage());
    });

    /** Each violation is a citation page of its own, ahead of the notice. */
    it("puts a citation page added for another violation before the notice", async () => {
        const { controller, show, tabs } = await mount();

        await act(() => controller.addPage(controller.form.citationPage));
        const form = controller.form;

        expect(tabs()).toEqual(["Page 1", "Page 2", "Page 3"]);
        expect(await show("Page 2", allPages(form))).toBe(form.getCitationPages()[1]);
        expect(await show("Page 3", allPages(form))).toBe(form.getNoticePage());
    });
});
