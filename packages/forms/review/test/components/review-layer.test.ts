import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount } from "@common/testing";
import { INavigationController, IPrintController, ControllerManagerContext } from "@forms/core";

import { ReviewLayer } from "../../src/components/review-layer";
import { ReviewThread } from "../../src/components/review-thread";
import { IReviewComment } from "../../src/models/review-comment";
import { assistant, firstName, osei, placement, review, IReviewOptions } from "../fixtures/review-form";
import { click } from "../fixtures/mount";

const held: IReviewComment = { at: 1_700_000_000_000, author: osei, id: "held-1", isResolved: false, source: "reviewer", target: firstName, text: "Wrong date." };
const suggested: IReviewComment = { ...held, author: assistant, id: "suggested-1", source: "assistant", text: "The date reads after the crash." };

/** Puts a control for each field id in the document, as the page collection does for the fields on the page showing. */
function drawControls(...fieldIds: string[]): void {
    for (const fieldId of fieldIds) {
        const control = document.createElement("div");
        control.dataset.fieldId = fieldId;
        document.body.append(control);
    }
}

function control(fieldId: string): Element {
    return document.querySelector(`[data-field-id="${fieldId}"]`)!;
}

function markers(): Array<Element> {
    return Array.from(document.querySelectorAll(".f-comment-marker"));
}

/** Mounts the layer over a form showing page 1, with the comments already held. */
function layer(options: IReviewOptions = {}, comments: ReadonlyArray<IReviewComment> = []) {
    const reviewed = review(options);
    const showModal = vi.fn();
    reviewed.controller.load(comments);
    reviewed.controllers.getController<INavigationController>(INavigationController).setActivePage("page-1");

    mount(createElement(ControllerManagerContext.Provider, { value: reviewed.controllers }, createElement(ReviewLayer, { showModal })));

    return { ...reviewed, showModal };
}

describe("ReviewLayer", () => {
    it("puts a marker in the control of every field on the page showing, for a reviewer to comment with", () => {
        drawControls("field-1", "field-2", "field-3");

        layer();

        expect(control("field-1").querySelectorAll(".f-comment-marker--empty")).toHaveLength(1);
        expect(control("field-2").querySelectorAll(".f-comment-marker--empty")).toHaveLength(1);
        expect(control("field-3").querySelectorAll(".f-comment-marker--empty")).toHaveLength(1);
        expect(control("field-1").querySelector(".f-comment-marker")!.getAttribute("aria-label")).toBe("Add a comment");
    });

    it("draws nothing until a page is showing", () => {
        drawControls("field-1");
        const reviewed = review();

        mount(createElement(ControllerManagerContext.Provider, { value: reviewed.controllers }, createElement(ReviewLayer, { showModal: vi.fn() })));

        expect(markers()).toHaveLength(0);
    });

    it("marks only the fields on the page showing", () => {
        drawControls("field-1", "field-2");

        layer({ placements: new Map([["field-1", placement("first-name")], ["field-2", placement("first-name", { pageId: "page-2", pageOrdinal: 1 })]]) });

        expect(markers()).toHaveLength(1);
        expect(control("field-1").querySelector(".f-comment-marker")).not.toBeNull();
    });

    it("follows the page showing", () => {
        drawControls("field-1", "field-2");

        const { controllers } = layer({ placements: new Map([["field-1", placement("first-name")], ["field-2", placement("first-name", { pageId: "page-2", pageOrdinal: 1 })]]) });

        act(() => controllers.getController<INavigationController>(INavigationController).setActivePage("page-2"));

        expect(markers()).toHaveLength(1);
        expect(control("field-2").querySelector(".f-comment-marker")).not.toBeNull();
    });

    it("skips a field whose control is not in the document", () => {
        drawControls("field-1", "field-3");

        layer();

        expect(markers()).toHaveLength(2);
    });

    it("shows how many comments a field has, and whether any is still open", () => {
        drawControls("field-1", "field-2");

        const { controller } = layer({}, [held, { ...held, id: "held-2", text: "Missing plate." }]);
        const marker = control("field-1").querySelector(".f-comment-marker")!;

        expect(marker.textContent).toBe("2");
        expect(marker.classList.contains("f-comment-marker--open")).toBe(true);
        expect(marker.getAttribute("aria-label")).toBe("2 comments");

        act(() => { controller.setResolved("held-1", true); controller.setResolved("held-2", true); });

        expect(marker.classList.contains("f-comment-marker--open")).toBe(false);
        expect(marker.getAttribute("aria-label")).toBe("2 comments, all resolved");
    });

    it("counts the assistant's suggestions on a field for a reviewer", () => {
        drawControls("field-1");

        layer({}, [held, suggested]);

        expect(control("field-1").querySelector(".f-comment-marker")!.textContent).toBe("2");
    });

    it("leaves the assistant's suggestions out of a field's count for its author", () => {
        drawControls("field-1");

        layer({ mode: "editable", role: "author", status: "rejected" }, [held, suggested]);

        expect(control("field-1").querySelector(".f-comment-marker")!.textContent).toBe("1");
    });

    it("marks only the fields that have comments when nobody can add one", () => {
        drawControls("field-1", "field-2");

        layer({ mode: "editable" }, [held]);

        expect(markers()).toHaveLength(1);
        expect(control("field-1").querySelector(".f-comment-marker")).not.toBeNull();
    });

    it("marks only the fields that have comments when the report is not in review", () => {
        drawControls("field-1", "field-2");

        layer({ status: "rejected" }, [held]);

        expect(markers()).toHaveLength(1);
        expect(control("field-1").querySelector(".f-comment-marker")).not.toBeNull();
    });

    it("stops inviting a comment on a field once the report leaves review", () => {
        drawControls("field-1", "field-2");

        const { controllers } = layer({}, [held]);

        expect(markers()).toHaveLength(2);

        act(() => controllers.getFormController().setForm(controllers.getFormController().form.setStatus("rejected")));

        expect(markers()).toHaveLength(1);
        expect(control("field-1").querySelector(".f-comment-marker")).not.toBeNull();
    });

    it("draws a marker for a comment as soon as one is added", () => {
        drawControls("field-1");

        const { controller } = layer();

        act(() => { controller.add(firstName, "Wrong date."); });

        expect(control("field-1").querySelector(".f-comment-marker")!.textContent).toBe("1");
    });

    it("opens the thread for the field when its marker is clicked", () => {
        drawControls("field-1");

        const { showModal } = layer();

        click(control("field-1").querySelector<HTMLElement>(".f-comment-marker")!);

        expect(showModal).toHaveBeenCalledWith(expect.objectContaining({
            title: "Person > Person details > First name",
            content: ReviewThread,
            contentProps: { canAdd: true, target: firstName }
        }));
    });

    describe("a locked field", () => {
        it("shows a reviewer a lock rather than an invitation, which opens nothing", () => {
            drawControls("field-1", "field-2");

            const { showModal } = layer({ lockedFields: ["field-1"] });
            const lock = control("field-1").querySelector<HTMLElement>(".f-comment-marker")!;

            expect(lock.classList.contains("f-comment-marker--locked")).toBe(true);
            expect(lock.tagName).toBe("SPAN");
            expect(lock.getAttribute("title")).toBe("Locked: this box can't be changed");
            expect(control("field-2").querySelector(".f-comment-marker--locked")).toBeNull();

            click(lock);

            expect(showModal).not.toHaveBeenCalled();
        });

        it("keeps its count, and opens a thread that adds nothing", () => {
            drawControls("field-1");

            const { showModal } = layer({ lockedFields: ["field-1"] }, [held]);
            const marker = control("field-1").querySelector<HTMLElement>(".f-comment-marker")!;

            expect(marker.textContent).toBe("1");

            click(marker);

            expect(showModal).toHaveBeenCalledWith(expect.objectContaining({ contentProps: { canAdd: false, target: firstName } }));
        });

        it("shows no lock to someone who could not comment anyway", () => {
            drawControls("field-1");

            layer({ lockedFields: ["field-1"], mode: "editable" });

            expect(markers()).toHaveLength(0);
        });
    });

    it("draws nothing while the form is printing", () => {
        drawControls("field-1");

        const { controllers } = layer();

        act(() => controllers.getController<IPrintController>(IPrintController).begin({ copyId: "fake-copy", copyName: "Fake copy", layout: "top-down", printedAt: new Date(2026, 11, 12, 14, 5), redacts: [] }));

        expect(markers()).toHaveLength(0);

        act(() => controllers.getController<IPrintController>(IPrintController).end());

        expect(markers()).toHaveLength(1);
    });
});
