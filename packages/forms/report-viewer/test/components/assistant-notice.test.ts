import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext } from "@forms/core";

import { AssistantNotice } from "../../src/components/review/assistant-notice";
import { IAssistantController } from "../../src/controllers/assistant-controller";
import { AssistantService, IAssistantService } from "../../src/services/assistant";
import { ValidationService } from "../../src/services/validation";
import { fakeForm } from "../fixtures/fake-form";

/** Mounts the notice over a report whose assistant controller the test moves along. */
function mount() {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm({ mode: "reviewable", status: "inReview" }));

    const assistantService = new AssistantService(new ValidationService());
    const crossCheck = vi.spyOn(assistantService, "crossCheck").mockResolvedValue(undefined);
    const services = createServices(registration => registration.registerInstance(IAssistantService, assistantService));
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(AssistantNotice))));

    return { check: controllers.getController<IAssistantController>(IAssistantController), container, controllers, crossCheck };
}

describe("AssistantNotice", () => {
    it("says nothing before the assistant reads the report", () => {
        expect(mount().container.textContent).toBe("");
    });

    it("says the assistant is reading the report while it is", () => {
        const { check, container } = mount();

        act(() => check.begin());

        expect(container.textContent).toContain("The assistant is reading the report...");
    });

    it("says nothing once the assistant made suggestions, which show for themselves", () => {
        const { check, container } = mount();

        act(() => { check.begin(); check.complete(2); });

        expect(container.textContent).toBe("");
    });

    it("says so when the assistant found nothing to suggest", () => {
        const { check, container } = mount();

        act(() => { check.begin(); check.complete(0); });

        expect(container.textContent).toBe("The assistant found nothing to suggest.");
    });

    it("says the assistant couldn't read the report, and tries again", () => {
        const { check, container, controllers, crossCheck } = mount();

        act(() => { check.begin(); check.fail(); });

        expect(container.textContent).toContain("The assistant couldn't read the report.");

        act(() => container.querySelector<HTMLElement>("#assistant-retry")!.click());

        expect(crossCheck).toHaveBeenCalledWith(controllers);
    });
});
