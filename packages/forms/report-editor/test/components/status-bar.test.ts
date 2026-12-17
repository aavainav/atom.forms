import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement, settle } from "@common/testing";
import { IDictationController, ControllerManager, ControllerManagerContext, FormModel, RuleCollection } from "@forms/core";
import { IAuditController } from "@forms/feature-audit";
import { IReviewComment, IReviewController } from "@forms/feature-review";

import StatusBar from "../../src/components/status-bar/status-bar";
import { fakeForm } from "../fixtures/fake-form";
import { fakeRecognizer } from "../fixtures/fake-recognizer";

const comment: IReviewComment = { at: 1, author: { id: "reviewer-1", name: "Reviewer One" }, id: "c-1", isResolved: false, source: "reviewer", target: { level: "form" }, text: "Needs a narrative." };

interface IMountOptions {
    readonly form?: FormModel<any>;
    readonly hasReview?: boolean;
    readonly withDetails?: boolean;
    readonly withDictationHelp?: boolean;
}

/** Mounts the bar over a fake form in a real controller manager, so what it reads comes from the real controllers. */
function mount(options: IMountOptions = {}) {
    const controllers = new ControllerManager();
    const form = options.form ?? fakeForm();
    controllers.setArrival({ kind: "started", formId: form.id ?? "", reason: "new" });
    controllers.loadForm(form);

    const onShowDetails = vi.fn();
    const onShowDictationHelp = vi.fn();
    const onShowIssues = vi.fn();
    const onShowReview = vi.fn();
    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(StatusBar, {
        hasReview: options.hasReview ?? false,
        tooltipPlacement: "top",
        onShowDetails: options.withDetails ? onShowDetails : undefined,
        onShowDictationHelp: options.withDictationHelp ? onShowDictationHelp : undefined,
        onShowIssues,
        onShowReview
    })));

    return { container, controllers, onShowDetails, onShowDictationHelp, onShowIssues, onShowReview, text: () => container.textContent ?? "" };
}

describe("StatusBar", () => {
    it("names every button in a tooltip, all opening where the report editor says", () => {
        const { container } = mount({ hasReview: true, withDetails: true, withDictationHelp: true });
        const tooltip = (id: string) => container.querySelector(`#${id}`)!.closest("[data-bs-toggle=tooltip]")!;

        for (const [id, title] of [
            ["status-bar-issues", "Check the report for issues"],
            ["status-bar-review", "Show review comments"],
            ["status-bar-details", "Report details"],
            ["status-bar-dictation-help", "Dictation help"]
        ]) {
            expect(tooltip(id).getAttribute("data-bs-original-title")).toBe(title);
            expect(tooltip(id).getAttribute("data-bs-placement")).toBe("top");
        }
    });

    describe("dictation", () => {
        /** Mounts the bar, listening through a fake recognizer. */
        function listening() {
            const mounted = mount();
            const fake = fakeRecognizer();
            const dictation = mounted.controllers.getController<IDictationController>(IDictationController);

            act(() => {
                dictation.setRecognizer(fake.recognizer);
                dictation.listen();
            });

            return { ...mounted, fake, segment: () => mounted.container.querySelector("#status-bar-dictation")?.textContent };
        }

        it("offers dictation's help only once it is given somewhere to show it, listening or not", () => {
            expect(mount().container.querySelector("#status-bar-dictation-help")).toBeNull();

            const { container, onShowDictationHelp } = mount({ withDictationHelp: true });
            act(() => container.querySelector<HTMLButtonElement>("#status-bar-dictation-help")!.click());

            expect(onShowDictationHelp).toHaveBeenCalledOnce();
        });

        it("shows nothing of dictation until it is listening", () => {
            expect(mount().container.querySelector("#status-bar-dictation")).toBeNull();
        });

        it("shows the words heard so far while it listens", () => {
            const { fake, segment } = listening();

            expect(segment()).toBe("Listening...");

            act(() => { fake.hearing("four four"); });

            expect(segment()).toBe("four four");
        });

        it("shows what the officer should know, such as there being no box to dictate into", async () => {
            const { fake, segment } = listening();

            act(() => { fake.hear("hello"); });
            await settle();

            expect(segment()).toBe("Click a box to dictate into it.");
        });

        it("keeps saying what went wrong once the recognizer fails", () => {
            const { fake, segment } = listening();

            act(() => { fake.fail("The microphone was not allowed."); });

            expect(segment()).toBe("The microphone was not allowed.");
        });

        it("goes once listening stops", () => {
            const { container, controllers } = listening();

            act(() => controllers.getController<IDictationController>(IDictationController).stopListening());

            expect(container.querySelector("#status-bar-dictation")).toBeNull();
        });
    });

    describe("what the report is", () => {
        it("shows the form's name, its status as a badge, and its edition", () => {
            const { container, text } = mount();

            expect(text()).toContain("Fake Form");
            expect(container.querySelector(".badge.text-bg-secondary")?.textContent).toBe("Draft");
            expect(text()).toContain("Rev. 1.0");
        });

        it("colours the badge by where the report stands", () => {
            expect(mount({ form: fakeForm({ status: "inReview" }) }).container.querySelector(".badge.text-bg-warning")).not.toBeNull();
        });

        it("shows the report's number when the form has one, and nothing in its place when it does not", () => {
            expect(mount({ form: fakeForm({ getReportNumber: () => "DCR-0042" }) }).text()).toContain("#DCR-0042");
            expect(mount().container.querySelector(".f-status-bar__number")).toBeNull();
        });
    });

    describe("how it is saved", () => {
        it("says a report never saved is not saved yet", () => {
            expect(mount().text()).toContain("Not saved yet");
        });

        it("says when it was last saved, from the audit", () => {
            const { controllers, text } = mount();

            act(() => controllers.getController<IAuditController>(IAuditController).recordSaved());

            expect(text()).toMatch(/Saved \d/);
        });

        it("says there are unsaved changes once the form differs from its last save", () => {
            expect(mount({ form: fakeForm({ getIsDirty: () => true }) }).text()).toContain("Unsaved changes");
        });

        it("has an icon for each state, to stand in for the words on a narrow screen, which keep them on hover", () => {
            const saved = (form?: FormModel<any>) => mount({ form }).container.querySelector(".f-status-bar__saved")!;
            const icon = (element: Element) => element.querySelector(".f-status-bar__saved-icon i")!.className;

            expect(icon(saved())).toContain("bi-circle");
            expect(icon(saved(fakeForm({ getIsDirty: () => true })))).toContain("bi-pencil-square");
            expect(saved().getAttribute("title")).toBe("Not saved yet");

            const { container, controllers } = mount();
            act(() => controllers.getController<IAuditController>(IAuditController).recordSaved());
            expect(icon(container.querySelector(".f-status-bar__saved")!)).toContain("bi-check2-circle");
        });
    });

    describe("its issues", () => {
        it("says the report has not been checked until the rules first run", () => {
            expect(mount().text()).toContain("Not checked");
        });

        it("shows the last check's result once they have", () => {
            const { controllers, text } = mount();

            act(() => {
                controllers.getRulesController(new RuleCollection([]));
                controllers.getRulesController().validate();
            });

            expect(text()).toContain("No issues");
        });

        it("asks for the rules to be run when the count is clicked", () => {
            const { container, onShowIssues } = mount();

            act(() => container.querySelector<HTMLButtonElement>("#status-bar-issues")!.click());

            expect(onShowIssues).toHaveBeenCalledOnce();
        });
    });

    describe("its comments", () => {
        it("counts the open comments only when the report has review", () => {
            expect(mount().container.querySelector("#status-bar-review")).toBeNull();

            const { controllers, text } = mount({ hasReview: true });
            act(() => controllers.getController<IReviewController>(IReviewController).load([comment]));

            expect(text()).toContain("1 open");
        });

        it("opens the review panel when the count is clicked", () => {
            const { container, onShowReview } = mount({ hasReview: true });

            act(() => container.querySelector<HTMLButtonElement>("#status-bar-review")!.click());

            expect(onShowReview).toHaveBeenCalledOnce();
        });
    });

    describe("its details", () => {
        it("offers the details only once it is given somewhere to show them", () => {
            expect(mount().container.querySelector("#status-bar-details")).toBeNull();

            const { container, onShowDetails } = mount({ withDetails: true });
            act(() => container.querySelector<HTMLButtonElement>("#status-bar-details")!.click());

            expect(onShowDetails).toHaveBeenCalledOnce();
        });
    });
});
