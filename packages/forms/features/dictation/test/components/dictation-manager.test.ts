import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { IDictationController, IPanelController, ISpeechRecognizer, ControllerManager, ControllerManagerContext } from "@forms/core";

import { DictationManager } from "../../src/components/dictation-manager";
import { IDictationService, DictationService } from "../../src/services/dictation";
import { fakeForm } from "../fixtures/fake-form";
import { fakeRecognizer } from "../fixtures/fake-recognizer";

/** Mounts the manager over a report, the host having registered the recognizer given, if any. */
function mount(recognizer?: ISpeechRecognizer) {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm());

    const dictationService = new DictationService();
    if (recognizer) {
        dictationService.registerRecognizer(recognizer);
    }

    const services = createServices(registration => registration.registerInstance(IDictationService, dictationService));
    const { unmount } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DictationManager))));

    return { controllers, dictation: controllers.getController<IDictationController>(IDictationController), unmount };
}

describe("DictationManager", () => {
    it("hands the host's recognizer to the report, and takes it back as it goes", () => {
        const { dictation, unmount } = mount(fakeRecognizer().recognizer);

        expect(dictation.canDictate).toBe(true);

        unmount();

        expect(dictation.canDictate).toBe(false);
    });

    it("hands nothing over when the host registered no recognizer", () => {
        expect(mount().dictation.canDictate).toBe(false);
    });

    it("opens the help panel when it hears \"dictation help\"", () => {
        const fake = fakeRecognizer();
        const { controllers, dictation } = mount(fake.recognizer);

        dictation.listen();
        fake.hear("dictation help");

        expect(controllers.getController<IPanelController>(IPanelController).open).toBe("dictation");
    });

    it("follows focus while it is mounted, and not once it goes", () => {
        const { dictation, unmount } = mount();
        const focusIn = vi.spyOn(dictation, "focusIn");
        const box = document.body.appendChild(document.createElement("input"));

        box.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
        expect(focusIn).toHaveBeenCalledWith(box);

        unmount();
        box.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));

        expect(focusIn).toHaveBeenCalledOnce();
    });
});
