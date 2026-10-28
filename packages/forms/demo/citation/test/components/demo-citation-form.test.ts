import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext, PageModel } from "@forms/core";
import { IValueListService } from "@forms/value-lists";

import DemoCitationForm from "../../src/components/demo-citation-form";
import { DemoCitationFormModel } from "../../src/models/demo-citation-form";
import { IDemoCitationService } from "../../src/services";
import { createForm } from "../fixtures/form";
import { getPageFieldIds } from "../fixtures/section";
import { createDemoCitationService, createValueLists } from "../fixtures/service";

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

/** Mounts the whole citation over a real form controller. */
async function mount() {
    const controllers = new ControllerManager();
    controllers.loadForm(await createForm());

    const valueLists = createValueLists();
    const services = createServices(registration => {
        registration.registerInstance(IDemoCitationService, createDemoCitationService(valueLists));
        registration.registerInstance(IValueListService, valueLists);
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DemoCitationForm, {}))));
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
    /** Each section follows its own data, so typing in one leaves the rest of the page as it was drawn. */
    it("redraws only the section an edit is made in", async () => {
        const { controller } = await mount();
        const form = controller.form;
        const page = form.getCitationPages()[0];
        const violator = page.getViolatorSection();
        const drawn = (name: string) => boxRenders.get(name) ?? 0;
        const before = { firstName: drawn(violator.getFirstName().name), officer: drawn(page.getOfficerSection().getOfficerName().name), location: drawn(page.getChargeSection().getLocation().name) };

        act(() => controller.getPageBinding(form.citationPage, page.id!).getSection(page.violatorSection).setValue(violator.firstName, "Dana"));

        expect(drawn(violator.getFirstName().name)).toBeGreaterThan(before.firstName);
        expect(drawn(page.getOfficerSection().getOfficerName().name)).toBe(before.officer);
        expect(drawn(page.getChargeSection().getLocation().name)).toBe(before.location);
    });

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
