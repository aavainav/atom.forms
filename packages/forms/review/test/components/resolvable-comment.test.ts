import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount } from "@common/testing";
import { ControllerManagerContext } from "@forms/core";

import { ResolvableComment } from "../../src/components/resolvable-comment";
import { IReviewComment } from "../../src/models/review-comment";
import { assistant, firstName, osei, review, IReviewOptions } from "../fixtures/review-form";
import { click, findButton } from "../fixtures/mount";

const held: IReviewComment = { at: 1_700_000_000_000, author: osei, id: "held-1", isResolved: false, source: "reviewer", target: firstName, text: "Wrong date." };

/** Mounts the comment over a review holding it, loaded rather than added, which an editable form refuses. */
function show(comment: IReviewComment = held, options: IReviewOptions = {}) {
    const reviewed = review(options);
    reviewed.controller.load([comment]);

    return { ...reviewed, container: mount(createElement(ControllerManagerContext.Provider, { value: reviewed.controllers }, createElement(ResolvableComment, { comment }))).container };
}

describe("ResolvableComment", () => {
    it("shows who made the comment and what it says", () => {
        const { container } = show();

        expect(container.textContent).toContain("Lt. Osei");
        expect(container.textContent).toContain("Wrong date.");
    });

    it("resolves an open comment", () => {
        const { container, controller } = show();

        click(findButton(container, "Resolve"));

        expect(controller.comments[0].isResolved).toBe(true);
    });

    it("reopens a resolved comment, and says it was resolved", () => {
        const { container, controller } = show({ ...held, isResolved: true });

        expect(container.textContent).toContain("Resolved");

        click(findButton(container, "Reopen"));

        expect(controller.comments[0].isResolved).toBe(false);
    });

    it("marks the assistant's suggestion, and dismisses it", () => {
        const { container, controller } = show({ ...held, author: assistant, source: "assistant" });

        expect(container.querySelector(".bi-stars")).not.toBeNull();

        click(findButton(container, "Dismiss"));

        expect(controller.comments[0].isResolved).toBe(true);
    });

    it("restores a dismissed suggestion, and says it was dismissed", () => {
        const { container, controller } = show({ ...held, author: assistant, isResolved: true, source: "assistant" });

        expect(container.textContent).toContain("Dismissed");

        click(findButton(container, "Restore"));

        expect(controller.comments[0].isResolved).toBe(false);
    });

    it("offers neither while the form is viewable", () => {
        const { container } = show(held, { mode: "viewable" });

        expect(findButton(container, "Resolve")).toBeUndefined();
        expect(findButton(container, "Reopen")).toBeUndefined();
    });
});
