import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";

import { PresetsOption } from "../../src/components/options/presets-option";
import { IPresetSelectorService, PresetSelectorService } from "../../src/services/preset-selector";
import { fakeCatalogItem } from "../fixtures/catalog-item";

function mount() {
    const presetSelectorService = new PresetSelectorService();
    const openSelector = vi.spyOn(presetSelectorService, "openSelector");
    const services = createServices(registration => registration.registerInstance(IPresetSelectorService, presetSelectorService));
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(PresetsOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), onError: vi.fn(), showModal: vi.fn(), title: "Apply a preset" })));

    return { button: container.querySelector<HTMLElement>("#presets-button")!, openSelector };
}

describe("PresetsOption", () => {
    it("is a button", () => {
        expect(mount().button).not.toBeNull();
    });

    it("asks for the presets panel to open when it is clicked, and not before", () => {
        const { button, openSelector } = mount();

        expect(openSelector).not.toHaveBeenCalled();

        act(() => button.click());

        expect(openSelector).toHaveBeenCalledTimes(1);
    });

    it("asks again each time it is clicked", () => {
        const { button, openSelector } = mount();

        act(() => button.click());
        act(() => button.click());

        expect(openSelector).toHaveBeenCalledTimes(2);
    });
});
