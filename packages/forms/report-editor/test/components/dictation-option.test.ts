import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IDictationController, ControllerManager, ControllerManagerContext } from "@forms/core";

import { DictationOption } from "../../src/components/options/dictation-option";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";
import { fakeRecognizer } from "../fixtures/fake-recognizer";

/** Mounts the option over a report whose dictation has the fake recognizer. */
function mount() {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm());
    const fake = fakeRecognizer();
    controllers.getController<IDictationController>(IDictationController).setRecognizer(fake.recognizer);

    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DictationOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), onError: vi.fn(), showModal: vi.fn(), title: "Dictate" })));
    const button = () => container.querySelector<HTMLButtonElement>("#dictation-button")!;

    return { button, controllers, fake };
}

describe("DictationOption", () => {
    it("starts listening, and stops again", () => {
        const { button, controllers, fake } = mount();

        act(() => button().click());
        expect(controllers.getController<IDictationController>(IDictationController).isListening).toBe(true);
        expect(fake.recognizer.start).toHaveBeenCalledOnce();

        act(() => button().click());
        expect(controllers.getController<IDictationController>(IDictationController).isListening).toBe(false);
    });

    it("turns red, and offers to stop, while it listens", () => {
        const { button } = mount();

        expect(button().className).toContain("btn-light");
        expect(button().querySelector(".bi-mic")).not.toBeNull();

        act(() => button().click());

        expect(button().className).toContain("btn-danger");
        expect(button().querySelector(".bi-mic-fill")).not.toBeNull();
    });
});
