import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IPanelController, ControllerManagerContext, ReportRole } from "@forms/core";

import { ReviewOption } from "../../src/components/review-option";
import { IReviewComment } from "../../src/models/review-comment";
import { assistant, osei, report, review } from "../fixtures/review-form";

const held: IReviewComment = { at: 1, author: osei, id: "held-1", isResolved: false, source: "reviewer", target: report, text: "Needs a narrative." };
const suggested: IReviewComment = { ...held, author: assistant, id: "suggested-1", source: "assistant", text: "No narrative." };

/** Mounts the option over the package's review fixture: a reviewable form in review, with Sgt. Rivera as the user. */
function mount(role: ReportRole = "author") {
    const reviewed = review({ role });
    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: reviewed.controllers }, createElement(ReviewOption, { title: "Review comments", tooltipPlacement: "bottom" })));

    return { ...reviewed, container };
}

/** What the tooltip will say: bootstrap moves a title into this attribute when it builds the tooltip. */
function tooltipTitle(container: HTMLElement): string | null {
    return container.querySelector("[data-bs-toggle=tooltip]")!.getAttribute("data-bs-original-title");
}

/** The badge on the button, where the number of open comments is shown. */
function badge(container: HTMLElement): HTMLElement | null {
    return container.querySelector<HTMLElement>("#review-button .badge");
}

describe("ReviewOption", () => {
    it("toggles the review panel when it is clicked", () => {
        const { container, controllers } = mount();
        const click = () => act(() => container.querySelector<HTMLElement>("#review-button")!.click());
        const open = () => controllers.getController<IPanelController>(IPanelController).open;

        click();
        expect(open()).toBe("review");

        click();
        expect(open()).toBeUndefined();
    });

    it("is named for what it opens, however many comments are open", () => {
        const { container, controller } = mount();
        expect(tooltipTitle(container)).toBe("Review comments");

        act(() => controller.load([held]));
        expect(tooltipTitle(container)).toBe("Review comments");
    });

    it("has no badge while every comment is resolved", () => {
        expect(badge(mount().container)).toBeNull();
    });

    it("badges the button with how many comments are open, following them as they are added and resolved", () => {
        const { container, controller } = mount();

        act(() => controller.load([held, { ...held, id: "held-2" }]));
        expect(badge(container)!.textContent).toBe("2 open");

        act(() => controller.setResolved("held-1", true));
        expect(badge(container)!.textContent).toBe("1 open");

        act(() => controller.setResolved("held-2", true));
        expect(badge(container)).toBeNull();
    });

    it("counts the assistant's open suggestions for a reviewer", () => {
        const { container, controller } = mount("reviewer");

        act(() => controller.load([held, suggested]));
        expect(badge(container)!.textContent).toBe("2 open");

        act(() => controller.setResolved("suggested-1", true));
        expect(badge(container)!.textContent).toBe("1 open");
    });

    it("leaves the assistant's suggestions out of the count for the author", () => {
        const { container, controller } = mount("author");

        act(() => controller.load([held, suggested]));

        expect(badge(container)!.textContent).toBe("1 open");
    });
});
