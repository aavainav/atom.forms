import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext } from "@forms/core";

import { ReviewPanel } from "../../src/components/review/review-panel";
import { IAssistantController } from "../../src/controllers/assistant-controller";
import { AssistantService, IAssistantService } from "../../src/services/assistant";
import { ValidationService } from "../../src/services/validation";
import { fakeForm } from "../fixtures/fake-form";

/** Mounts the panel over a report in review, with a user to comment as. */
function mount() {
    const controllers = new ControllerManager();
    controllers.setUser({ id: "osei", name: "Lt. Osei" });
    controllers.loadForm(fakeForm({ mode: "reviewable", status: "inReview" }));

    const services = createServices(registration => registration.registerInstance(IAssistantService, new AssistantService(new ValidationService())));
    const onClose = vi.fn();
    const showModal = vi.fn();
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ReviewPanel, { onClose, showModal }))));

    return { check: controllers.getController<IAssistantController>(IAssistantController), container, onClose, showModal };
}

describe("ReviewPanel", () => {
    it("shows the comments under how the assistant's reading stands", () => {
        const { check, container } = mount();

        act(() => check.begin());

        expect(container.querySelector("h5")?.textContent).toBe("Review");
        expect(container.textContent).toContain("The assistant is reading the report...");
    });

    it("closes from its header", () => {
        const { container, onClose } = mount();

        act(() => container.querySelector<HTMLElement>(".btn-close")!.click());

        expect(onClose).toHaveBeenCalledOnce();
    });

    it("comments on the report through the modal it is given", () => {
        const { container, showModal } = mount();
        const comment = Array.from(container.querySelectorAll("button")).find(button => button.textContent === "Comment on the report");

        act(() => comment!.click());

        expect(showModal).toHaveBeenCalledOnce();
    });
});
