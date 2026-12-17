import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IDictationController, ControllerManager, IDictationName, ControllerManagerContext } from "@forms/core";

import { DictationContents } from "../../src/components/dictation/dictation-contents";
import { fakeForm } from "../fixtures/fake-form";

/** Mounts the help over a report, its page's box names as given. */
function mount(names: Array<IDictationName> = []) {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm());
    // the names are worked out from a real form's definitions, which the core tests cover
    vi.spyOn(controllers.getController<IDictationController>(IDictationController), "getDictationNames").mockReturnValue(names);

    const onClose = vi.fn();
    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DictationContents, { onClose })));

    return { container, controllers, onClose, text: () => container.textContent ?? "" };
}

describe("DictationContents", () => {
    it("lists every command the report's dictation understands, with what it does", () => {
        const { controllers, text } = mount();

        for (const command of controllers.getController<IDictationController>(IDictationController).commands) {
            expect(text()).toContain(command.phrase);
            expect(text()).toContain(command.description);
        }
    });

    it("shows how to fill boxes by name, tick a checkbox, erase, reach a row and change page", () => {
        const { text } = mount();

        for (const phrase of ["plate 4471 KD", "seat belt", "plate erase", "passenger 2 first name", "page two"]) {
            expect(text()).toContain(phrase);
        }
    });

    it("names the boxes on the page showing, each with its other names", () => {
        const names: Array<IDictationName> = [{ label: "First name", names: [] }, { label: "Plate #", names: ["plate", "tag"] }];

        expect(mount(names).container.querySelector(".f-dictation-help__labels")?.textContent).toBe("First name · Plate # (plate, tag)");
    });

    it("says so when no page is showing", () => {
        expect(mount().text()).toContain("No page showing.");
    });

    it("closes when its close button is pressed", () => {
        const { container, onClose } = mount();

        act(() => container.querySelector<HTMLButtonElement>(".btn-close")!.click());

        expect(onClose).toHaveBeenCalledOnce();
    });
});
