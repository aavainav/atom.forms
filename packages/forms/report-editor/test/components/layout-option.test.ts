import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount as mountElement } from "@common/testing";
import { ILayoutController, ControllerManager, ControllerManagerContext } from "@forms/core";

import { LayoutOption } from "../../src/components/options/layout-option";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";

/** Mounts the option over a report's own controllers, laid out on paper as a report starts. */
function mount() {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm({ getPages: () => [], getPagesFor: () => [] }));

    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(LayoutOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), onError: () => undefined, showModal: () => undefined, title: "Switch between paper and the wizard" })));

    return {
        button: () => container.querySelector<HTMLElement>("#layout-button")!,
        controllers,
        icon: () => container.querySelector("i")!.classList,
        tooltip: () => container.querySelector("[data-bs-toggle='tooltip']")!.getAttribute("data-bs-original-title")
    };
}

describe("LayoutOption", () => {
    it("offers the wizard, with its steps, while the report is on paper", () => {
        const { icon, tooltip } = mount();

        expect(icon().contains("bi-list-ol")).toBe(true);
        expect(tooltip()).toBe("Switch to the wizard");
    });

    it("switches the report to the wizard when it is clicked, then offers paper back", () => {
        const { button, controllers, icon, tooltip } = mount();

        act(() => button().click());

        expect(controllers.getController<ILayoutController>(ILayoutController).layout).toBe("wizard");
        expect(icon().contains("bi-file-earmark-text")).toBe(true);
        expect(tooltip()).toBe("Switch to paper");

        act(() => button().click());

        expect(controllers.getController<ILayoutController>(ILayoutController).layout).toBe("paper");
    });
});
