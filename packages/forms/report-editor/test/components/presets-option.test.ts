import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IPanelController, ControllerManager, ControllerManagerContext } from "@forms/core";

import { PresetsOption } from "../../src/components/options/presets-option";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";

function mount() {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm());
    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(PresetsOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), getBundle: vi.fn(), onError: vi.fn(), onSuccess: vi.fn(), showModal: vi.fn(), title: "Apply a preset" })));

    return { button: container.querySelector<HTMLElement>("#presets-button")!, open: () => controllers.getController<IPanelController>(IPanelController).open };
}

describe("PresetsOption", () => {
    it("is a button", () => {
        expect(mount().button).not.toBeNull();
    });

    it("opens the presets panel when it is clicked, and not before", () => {
        const { button, open } = mount();

        expect(open()).toBeUndefined();

        act(() => button.click());

        expect(open()).toBe("presets");
    });

    it("leaves the presets panel open when it is clicked again", () => {
        const { button, open } = mount();

        act(() => button.click());
        act(() => button.click());

        expect(open()).toBe("presets");
    });
});
