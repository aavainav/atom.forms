import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext } from "@forms/core";
import { IValueListService } from "@forms/value-lists";

import DemoWarningForm from "../../src/components/demo-warning-form";
import { DemoWarningFormModel } from "../../src/models/demo-warning-form";
import { IDemoWarningService } from "../../src/services";
import { createForm } from "../fixtures/form";
import { getPageFieldIds } from "../fixtures/section";
import { createDemoWarningService, createValueLists } from "../fixtures/service";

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

/** Mounts the whole warning over a real form controller. */
async function mount() {
    const controllers = new ControllerManager();
    controllers.loadForm(await createForm());

    const valueLists = createValueLists();
    const services = createServices(registration => {
        registration.registerInstance(IDemoWarningService, createDemoWarningService(valueLists));
        registration.registerInstance(IValueListService, valueLists);
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DemoWarningForm, {}))));
    await settle();

    return { container, controller: controllers.getFormController<DemoWarningFormModel>() };
}

describe("DemoWarningForm", () => {
    /** Each section follows its own data, so typing in one leaves the rest of the page as it was drawn. */
    it("redraws only the section an edit is made in", async () => {
        const { controller } = await mount();
        const form = controller.form;
        const page = form.getWarningPage();
        const person = page.getPersonSection();
        const drawn = (name: string) => boxRenders.get(name) ?? 0;
        const before = { firstName: drawn(person.getFirstName().name), officer: drawn(page.getOfficerSection().getOfficerName().name), location: drawn(page.getStopSection().getLocation().name) };

        act(() => controller.getPageBinding(form.warningPage, page.id!).getSection(page.personSection).setValue(person.firstName, "Dana"));

        expect(drawn(person.getFirstName().name)).toBeGreaterThan(before.firstName);
        expect(drawn(page.getOfficerSection().getOfficerName().name)).toBe(before.officer);
        expect(drawn(page.getStopSection().getLocation().name)).toBe(before.location);
    });

    it("draws its one page", async () => {
        const { container, controller } = await mount();

        expect(Array.from(container.querySelectorAll(".nav-link")).map(tab => tab.textContent)).toEqual(["Page 1"]);
        expect(getPageFieldIds(controller.form.getWarningPage()).filter(id => !document.getElementById(id))).toEqual([]);
    });
});
