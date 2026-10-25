// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { fakeServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext, FormModel } from "@forms/core";

import { ViolationsOption } from "../../src/components/violations-option";
import { IViolationBinding } from "../../src/models/violation-binding";
import { IViolationSelectorService, IViolationService } from "../../src/services";
import { createBinding, createFakeForm } from "../fixtures/fake-form";

function mount(form: FormModel<any>, binding: IViolationBinding | null = createBinding()) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);

    const openSelector = vi.fn();
    const services = fakeServices([
        [IViolationSelectorService, { openSelector }],
        [IViolationService, { getBinding: () => binding ?? undefined }]
    ]);
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ViolationsOption, { tooltipPlacement: "bottom", catalogItem: {} as never, title: "Violations" }))));

    const button = () => container.querySelector<HTMLButtonElement>("#violations-button")!;

    return { button, controllers, openSelector };
}

describe("ViolationsOption", () => {
    it("opens the selector when it is clicked", () => {
        const { button, openSelector } = mount(createFakeForm());

        act(() => button().click());

        expect(button().disabled).toBe(false);
        expect(openSelector).toHaveBeenCalledTimes(1);
    });

    it("is disabled once the form is no longer editable, and opens nothing", () => {
        const { button, openSelector } = mount(createFakeForm({ mode: "viewable" }));

        act(() => button().click());

        expect(button().disabled).toBe(true);
        expect(openSelector).not.toHaveBeenCalled();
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

    it("is not disabled for a form that declares no binding, which has nothing to close", () => {
        expect(mount(createFakeForm({ mode: "viewable" }), null).button().disabled).toBe(false);
    });
});
