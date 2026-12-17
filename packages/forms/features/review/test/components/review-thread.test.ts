import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount } from "@common/testing";
import { ControllerManagerContext } from "@forms/core";

import { ReviewThread } from "../../src/components/review-thread";
import { IReviewComment } from "../../src/models/review-comment";
import { firstName, lastName, osei, review, IReviewOptions } from "../fixtures/review-form";
import { click, findButton, type } from "../fixtures/mount";

const held: IReviewComment = { at: 1_700_000_000_000, author: osei, id: "held-1", isResolved: false, source: "reviewer", target: firstName, text: "Wrong date." };

/** Mounts the thread on the first name field, with the comments already held; they are loaded rather than added, which an editable form refuses. */
function thread(options: IReviewOptions = {}, comments: ReadonlyArray<IReviewComment> = [], canAdd?: boolean) {
    const reviewed = review(options);
    reviewed.controller.load(comments);

    return { ...reviewed, container: mount(createElement(ControllerManagerContext.Provider, { value: reviewed.controllers }, createElement(ReviewThread, { canAdd, target: firstName }))).container };
}

describe("ReviewThread", () => {
    it("says so when there are no comments yet", () => {
        expect(thread().container.textContent).toContain("No comments yet.");
    });

    it("shows the comments on its target, and only those", () => {
        const { container } = thread({}, [held, { ...held, id: "held-2", target: lastName, text: "Wrong plate." }]);

        expect(container.textContent).toContain("Wrong date.");
        expect(container.textContent).toContain("Lt. Osei");
        expect(container.textContent).not.toContain("Wrong plate.");
        expect(container.textContent).not.toContain("No comments yet.");
    });

    describe("while the form is reviewable and in review", () => {
        it("adds a comment from the text typed, and clears the text", () => {
            const { container, controller } = thread();

            type(container.querySelector("textarea"), "Wrong date.");
            click(findButton(container, "Comment"));

            expect(controller.getComments(firstName).map(comment => comment.text)).toEqual(["Wrong date."]);
            expect(container.textContent).toContain("Wrong date.");
            expect(container.querySelector("textarea")!.value).toBe("");
        });

        it("will not add a comment with no text", () => {
            const { container } = thread();

            expect(findButton(container, "Comment")!.disabled).toBe(true);

            type(container.querySelector("textarea"), "   ");

            expect(findButton(container, "Comment")!.disabled).toBe(true);
        });

        it("offers no way to add a comment on a locked box, while still showing and resolving its comments", () => {
            const { container, controller } = thread({}, [held], false);

            expect(container.querySelector("textarea")).toBeNull();
            expect(findButton(container, "Comment")).toBeUndefined();
            expect(container.textContent).toContain("Wrong date.");

            click(findButton(container, "Resolve"));

            expect(controller.openCount).toBe(0);
        });
    });

    describe("while the form is not in review", () => {
        it("offers no way to add a comment", () => {
            const { container } = thread({ status: "rejected" });

            expect(container.querySelector("textarea")).toBeNull();
            expect(findButton(container, "Comment")).toBeUndefined();
        });

        it("stops offering one once the report leaves review", () => {
            const { container, controllers } = thread();

            expect(container.querySelector("textarea")).not.toBeNull();

            act(() => controllers.getFormController().setForm(controllers.getFormController().form.setStatus("approved")));

            expect(container.querySelector("textarea")).toBeNull();
        });
    });

    describe("while the form is editable", () => {
        it("offers no way to add a comment", () => {
            const { container } = thread({ mode: "editable" });

            expect(container.querySelector("textarea")).toBeNull();
            expect(findButton(container, "Comment")).toBeUndefined();
        });

        it("lets the officer resolve a comment, and reopen it", () => {
            const { container, controller } = thread({ mode: "editable" }, [held]);

            click(findButton(container, "Resolve"));

            expect(controller.openCount).toBe(0);
            expect(container.textContent).toContain("Resolved");

            click(findButton(container, "Reopen"));

            expect(controller.openCount).toBe(1);
        });
    });

    describe("while the form is viewable", () => {
        it("offers neither adding nor resolving", () => {
            const { container } = thread({ mode: "viewable" }, [held]);

            expect(container.textContent).toContain("Wrong date.");
            expect(container.querySelector("textarea")).toBeNull();
            expect(findButton(container, "Resolve")).toBeUndefined();
        });
    });
});
