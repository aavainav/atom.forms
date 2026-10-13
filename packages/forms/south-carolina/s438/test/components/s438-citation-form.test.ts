import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { fakeServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, PageCollection, SectionDefinition, SectionModel } from "@forms/core";

import S438Form from "../../src/components/s438-citation-form";
import { S438FormModel } from "../../src/models/s438-form";
import { IS438CitationService, S438CitationService } from "../../src/services";
import { createForm, createTrialForm } from "../fixtures/form";
import { getFieldIds } from "../fixtures/mount";

/** Mounts the whole form over a real form controller holding the form given. */
function mount(form: S438FormModel) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);

    const services = fakeServices([[IS438CitationService, new S438CitationService()]]);
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(S438Form, { controllers })));

    return {
        container,
        controller: controllers.getFormController<S438FormModel>(),
        tab: (title: string) => Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).find(tab => tab.textContent === title)!,
        tabs: () => Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent)
    };
}

/** Whether the first page of the collection is the one drawn, told by its own field boxes being in the document; only the active tab's page is drawn. */
function isDrawn(pages: PageCollection): boolean {
    const page = pages.getFirstPage();

    return page.definition.children
        .filter(child => child instanceof SectionDefinition)
        .flatMap(definition => getFieldIds(page.get<SectionModel>(definition), definition))
        .some(id => document.getElementById(id) !== null);
}

describe("S438Form", () => {
    it("lays a court citation out as its front page and then its notice page", async () => {
        const form = await createForm();
        const { tabs } = mount(form);

        expect(tabs()).toEqual(["Page 1", "Page 2"]);
        expect(isDrawn(form.getFrontPageCollection())).toBe(true);
    });

    it("lays a trial citation out as its trial page and then its notice page", async () => {
        const form = await createTrialForm();
        const { tabs } = mount(form);

        expect(tabs()).toEqual(["Page 1", "Page 2"]);
        expect(isDrawn(form.getTrialPageCollection())).toBe(true);
    });

    it("shows the notice when its tab is picked", async () => {
        const form = await createForm();
        const { container, tab } = mount(form);

        expect(container.textContent).not.toContain("NOTICE");

        act(() => tab("Page 2").click());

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
