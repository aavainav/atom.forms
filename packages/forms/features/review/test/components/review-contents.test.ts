import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount } from "@common/testing";
import { ServicesContext } from "@common/react";
import { INavigationController, ControllerManagerContext } from "@forms/core";

import { ReviewContents } from "../../src/components/review-contents";
import { ReviewThread } from "../../src/components/review-thread";
import { IAssistantController } from "../../src/controllers/assistant-controller";
import { IReviewComment } from "../../src/models/review-comment";
import { IAssistantService, AssistantService } from "../../src/services/assistant";
import { assistant, firstName, osei, report, review, IReviewOptions } from "../fixtures/review-form";
import { click, findButton } from "../fixtures/mount";

const held: IReviewComment = { at: 1_700_000_000_000, author: osei, id: "held-1", isResolved: false, source: "reviewer", target: firstName, text: "Wrong date." };
const suggested: IReviewComment = { ...held, author: assistant, id: "suggested-1", source: "assistant", text: "The date reads after the crash." };

/** Mounts the contents, as the panel does when it opens, with the comments already held and a real assistant service for its notice. */
function panel(options: IReviewOptions = {}, comments: ReadonlyArray<IReviewComment> = []) {
    const reviewed = review(options);
    const onClose = vi.fn();
    const showModal = vi.fn();
    const services = createServices(registration => registration.registerInstance(IAssistantService, new AssistantService()));
    reviewed.controller.load(comments);

    return { ...reviewed, container: mount(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: reviewed.controllers }, createElement(ReviewContents, { onClose, showModal })))).container, onClose, showModal };
}

describe("ReviewContents", () => {
    it("titles the panel, and leaves the off-canvas around it to whoever mounts it", () => {
        const { container } = panel();

        expect(container.querySelector("h5")!.textContent).toBe("Review");
        expect(container.querySelector(".offcanvas")).toBeNull();
    });

    it("says so when there are no comments yet", () => {
        expect(panel().container.textContent).toContain("No comments yet.");
    });

    it("closes from its header", () => {
        const { container, onClose } = panel();

        click(container.querySelector<HTMLElement>(".btn-close")!);

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("lists every comment with where in the form it was made, the open ones first", () => {
        const { container } = panel({}, [
            { ...held, id: "held-1", isResolved: true, text: "Done already." },
            { ...held, id: "held-2", text: "Wrong date." },
            { ...held, id: "held-3", target: report, text: "Needs a narrative." }
        ]);

        const text = container.textContent!;

        expect(text).toContain("Person > Person details > First name");
        expect(text).toContain("Report");
        expect(text.indexOf("Wrong date.")).toBeLessThan(text.indexOf("Done already."));
        expect(text.indexOf("Needs a narrative.")).toBeLessThan(text.indexOf("Done already."));
        expect(text.indexOf("Wrong date.")).toBeLessThan(text.indexOf("Needs a narrative."));
    });

    it("takes the user to what a comment is about, and closes", () => {
        const { container, controllers, onClose } = panel({}, [held]);

        click(findButton(container, "Person > Person details > First name"));

        expect(controllers.getController<INavigationController>(INavigationController).target).toEqual({ fieldId: "field-1", pageId: "page-1" });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("lists the assistant's suggestions for a reviewer under their own heading, after the comments", () => {
        const { container } = panel({}, [suggested, held]);
        const text = container.textContent!;

        expect(text).toContain("Suggestions (1)");
        expect(text.indexOf("Wrong date.")).toBeLessThan(text.indexOf("Suggestions (1)"));
        expect(text.indexOf("Suggestions (1)")).toBeLessThan(text.indexOf("The date reads after the crash."));
    });

    it("leaves the assistant's suggestions out for anyone else reading the report", () => {
        const { container } = panel({ mode: "editable", role: "author", status: "rejected" }, [suggested, held]);

        expect(container.textContent).not.toContain("Suggestions");
        expect(container.textContent).not.toContain("The date reads after the crash.");
        expect(container.textContent).toContain("Wrong date.");
    });

    it("says how the assistant's reading stands, at the top of the panel", () => {
        const { container, controllers } = panel();

        act(() => controllers.getController<IAssistantController>(IAssistantController).begin());

        const text = container.textContent!;

        expect(text).toContain("The assistant is reading the report...");
        expect(text.indexOf("The assistant is reading the report...")).toBeLessThan(text.indexOf("Comment on the report"));
    });

    it("offers nowhere to go for a comment on the whole report", () => {
        const { container } = panel({}, [{ ...held, target: report }]);

        expect(findButton(container, "Report")).toBeUndefined();
        expect(container.textContent).toContain("Report");
    });

    it("resolves a comment from the list", () => {
        const { container, controller } = panel({}, [held]);

        click(findButton(container, "Resolve"));

        expect(controller.openCount).toBe(0);
        expect(container.textContent).toContain("Resolved");
    });

    it("lets a reviewer comment on the report as a whole", () => {
        const { container, showModal } = panel();

        click(findButton(container, "Comment on the report"));

        expect(showModal).toHaveBeenCalledWith(expect.objectContaining({
            title: "Report",
            content: ReviewThread,
            contentProps: { canAdd: true, target: report }
        }));
    });

    it("offers no comment on the report while the form is not reviewable", () => {
        expect(findButton(panel({ mode: "editable" }).container, "Comment on the report")).toBeUndefined();
    });

    it("offers no comment on the report while the form is not in review", () => {
        expect(findButton(panel({ status: "draft" }).container, "Comment on the report")).toBeUndefined();
    });

    it("stops offering a comment on the report once the report leaves review", () => {
        const { container, controllers } = panel();

        expect(findButton(container, "Comment on the report")).toBeDefined();

        act(() => controllers.getFormController().setForm(controllers.getFormController().form.setStatus("rejected")));

        expect(findButton(container, "Comment on the report")).toBeUndefined();
    });
});
