// @vitest-environment jsdom
import { act, createElement, Profiler } from "react";
import { describe, expect, it } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { IPanelController, ControllerManager, ControllerManagerContext, FormModel } from "@forms/core";

import { ViolationsOption } from "../../src/components/violations-option";
import { IViolationBinding } from "../../src/models/violation-binding";
import { IViolationService, ViolationService } from "../../src/services";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { createBinding, createFakeForm } from "../fixtures/fake-form";

function mount(form: FormModel<any>, binding: IViolationBinding | null = createBinding()) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);

    const catalogItem = fakeCatalogItem();
    const violationService = new ViolationService();
    if (binding) {
        violationService.registerViolations(catalogItem, binding);
    }
    const services = createServices(registration => registration.registerInstance(IViolationService, violationService));
    let renders = 0;
    const option = createElement(ViolationsOption, { tooltipPlacement: "bottom", catalogItem, title: "Violations" });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(Profiler, { id: "option", onRender: () => { renders += 1; } }, option))));

    const button = () => container.querySelector<HTMLButtonElement>("#violations-button")!;
    const open = () => controllers.getController<IPanelController>(IPanelController).open;

    return { button, controllers, getRenders: () => renders, open };
}

describe("ViolationsOption", () => {
    it("opens the violations panel when it is clicked", () => {
        const { button, open } = mount(createFakeForm());

        act(() => button().click());

        expect(button().disabled).toBe(false);
        expect(open()).toBe("violations");
    });

    it("is disabled once the form is no longer editable, and opens nothing", () => {
        const { button, open } = mount(createFakeForm({ mode: "viewable" }));

        act(() => button().click());

        expect(button().disabled).toBe(true);
        expect(open()).toBeUndefined();
    });

    it("is disabled while the form has locked the pages a violation lands on, though it is still editable", () => {
        expect(mount(createFakeForm({ lockedPageSets: ["citation"] })).button().disabled).toBe(true);
    });

    it("stays open while the form has locked only some other set of pages", () => {
        expect(mount(createFakeForm({ lockedPageSets: ["notice"] })).button().disabled).toBe(false);
    });

    it("closes as the form does, without being remounted", () => {
        const { button, controllers } = mount(createFakeForm());

        expect(button().disabled).toBe(false);

        act(() => controllers.getFormController().update({ update: () => createFakeForm({ lockedPageSets: ["citation"] }) }));

        expect(button().disabled).toBe(true);
    });

    it("redraws nothing for an edit that leaves it open", () => {
        const { controllers, getRenders } = mount(createFakeForm());
        const before = getRenders();

        act(() => controllers.getFormController().update({ update: () => createFakeForm() }));

        expect(getRenders()).toBe(before);
    });

    /** Starting a new form replaces the form controller, which the button must not be left listening to. */
    it("follows a new form swapped into the same manager", () => {
        const { button, controllers } = mount(createFakeForm());

        act(() => { controllers.loadForm(createFakeForm({ id: "form-2", mode: "viewable" })); });

        expect(button().disabled).toBe(true);
    });

    it("is not disabled for a form that declares no binding, which has nothing to close", () => {
        expect(mount(createFakeForm({ mode: "viewable" }), null).button().disabled).toBe(false);
    });
});
