import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext, ReportRole } from "@forms/core";
import { IReviewComment, IReviewController } from "@forms/feature-review";

import { ReviewOption } from "../../src/components/options/review-option";
import { IReviewService, ReviewService } from "../../src/services/review";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";

const held: IReviewComment = { at: 1, author: { id: "9", name: "Lt. Osei" }, id: "held-1", isResolved: false, source: "reviewer", target: { level: "form" }, text: "Needs a narrative." };
const suggested: IReviewComment = { ...held, author: { id: "assistant", name: "Report assistant" }, id: "suggested-1", source: "assistant", text: "No narrative." };

function mount(role: ReportRole = "author") {
    const controllers = new ControllerManager();
    controllers.setRole(role);
    controllers.loadForm(fakeForm({ mode: "reviewable" }));

    const reviewService = new ReviewService();
    const services = createServices(registration => registration.registerInstance(IReviewService, reviewService));
    const { container } = mountElement(createElement(ServicesContext.Provider, {
        value: services
    }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ReviewOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), onError: vi.fn(), showModal: vi.fn(), title: "Review comments" }))));

    return { container, review: controllers.getController<IReviewController>(IReviewController), reviewService };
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
    it("asks for the review panel to be toggled when it is clicked", () => {
        const { container, reviewService } = mount();
        const toggled = vi.fn();
        reviewService.onTogglePanel(toggled);

        act(() => container.querySelector<HTMLElement>("#review-button")!.click());

        expect(toggled).toHaveBeenCalledTimes(1);
    });

    it("is named for what it opens, however many comments are open", () => {
        const { container, review } = mount();
        expect(tooltipTitle(container)).toBe("Review comments");

        act(() => review.load([held]));
        expect(tooltipTitle(container)).toBe("Review comments");
    });

    it("has no badge while every comment is resolved", () => {
        expect(badge(mount().container)).toBeNull();
    });

    it("badges the button with how many comments are open, following them as they are added and resolved", () => {
        const { container, review } = mount();

        act(() => review.load([held, { ...held, id: "held-2" }]));
        expect(badge(container)!.textContent).toBe("2 open");

        act(() => review.setResolved("held-1", true));
        expect(badge(container)!.textContent).toBe("1 open");

        act(() => review.setResolved("held-2", true));
        expect(badge(container)).toBeNull();
    });

    it("counts the assistant's open suggestions for a reviewer", () => {
        const { container, review } = mount("reviewer");

        act(() => review.load([held, suggested]));
        expect(badge(container)!.textContent).toBe("2 open");

        act(() => review.setResolved("suggested-1", true));
        expect(badge(container)!.textContent).toBe("1 open");
    });

    it("leaves the assistant's suggestions out of the count for the author", () => {
        const { container, review } = mount("author");

        act(() => review.load([held, suggested]));

        expect(badge(container)!.textContent).toBe("1 open");
    });
});
