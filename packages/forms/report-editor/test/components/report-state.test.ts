import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, fakeConfigurator, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { IDictationController, ControllerManager, ControllerManagerContext, FormModel, ReportRole, RuleCollection } from "@forms/core";
import { IAuditController, IAuditDescriptionService, AuditDescriptionService } from "@forms/feature-audit";
import { IReviewComment, IReviewController } from "@forms/feature-review";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { IPanelController } from "@forms/workbench";
import { WorkflowService } from "@forms/workflow";

import ReportState from "../../src/components/status-bar/report-state";
import { ReportEditorModule } from "../../src/module";
import { IFeatureService, FeatureService, ReportEditorOptionRuleOverrides } from "../../src/services/feature";
import { IReportEditorDataManager, IReportEditorService, ReportEditorService } from "../../src/services/report-editor";
import { IReviewService, ReviewService } from "../../src/services/review";
import { IValidationService, ValidationService } from "../../src/services/validation";
import { dataManagerWith } from "../fixtures/data-manager";
import { fakeForm } from "../fixtures/fake-form";
import { fakeRecognizer } from "../fixtures/fake-recognizer";

const comment: IReviewComment = { at: 1, author: { id: "reviewer-1", name: "Reviewer One" }, id: "c-1", isResolved: false, source: "reviewer", target: { level: "form" }, text: "Needs a narrative." };

/** A host that keeps the comments, which an editable report needs before it offers review. */
const keepsComments: Partial<IReportEditorDataManager<any>> = { writeComments: async () => undefined };

interface IMountOptions {
    /** Where the report is kept: nowhere unless said otherwise. */
    readonly dataManager?: Partial<IReportEditorDataManager<any>>;
    /** The report: a fake crash report, an editable draft, unless said otherwise. */
    readonly form?: FormModel<any>;
    /** The host's changes to the options' rules. */
    readonly optionRules?: ReportEditorOptionRuleOverrides;
    /** How the user stands to the report: an author unless said otherwise. */
    readonly role?: ReportRole;
}

/** Mounts the bar's end over a form in a real controller manager, against the real services and the report editor's own options, so what it shows and offers comes from them. */
function mount({ dataManager, form = fakeForm(), optionRules, role = "author" }: IMountOptions = {}) {
    const controllers = new ControllerManager();
    controllers.setRole(role);
    controllers.setArrival({ kind: "started", formId: form.id ?? "", reason: "new" });
    controllers.loadForm(form);

    const reviewService = new ReviewService();
    const services = createServices(registration => {
        registration.registerInstance(IAuditDescriptionService, new AuditDescriptionService());
        registration.registerInstance(IFeatureService, new FeatureService());
        registration.registerInstance(IReportEditorService, new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService()));
        registration.registerInstance(IReviewService, reviewService);
        registration.registerInstance(IValidationService, new ValidationService());
    });
    // the options register before configure awaits the host, so they are in place without waiting on it
    void new ReportEditorModule().configure(fakeConfigurator({ services }));

    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services },
        createElement(ControllerManagerContext.Provider, { value: controllers },
            createElement(ReportState, { dataManager: dataManager && dataManagerWith(dataManager), optionRules, tooltipPlacement: "top" }))));

    return { container, controllers, reviewService, text: () => container.textContent ?? "" };
}

describe("ReportState", () => {
    it("sits in a group at the status bar's end", () => {
        expect(mount().container.firstElementChild!.className).toBe("f-status-bar__group f-status-bar__group--end");
    });

    it("names every button in a tooltip, all opening where the report editor says", () => {
        const { container, controllers } = mount({ dataManager: keepsComments });
        // an author is offered dictation's help once there is a recognizer, and the comments once there is one to read
        act(() => {
            controllers.getController<IDictationController>(IDictationController).setRecognizer(fakeRecognizer().recognizer);
            controllers.getController<IReviewController>(IReviewController).load([comment]);
        });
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
        /** Mounts the bar's end, listening through a fake recognizer. */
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

        it("offers dictation's help once the recognizer is handed over, which is after the first render, and opens it", () => {
            const { container, controllers } = mount();
            expect(container.querySelector("#status-bar-dictation-help")).toBeNull();

            act(() => controllers.getController<IDictationController>(IDictationController).setRecognizer(fakeRecognizer().recognizer));
            act(() => container.querySelector<HTMLButtonElement>("#status-bar-dictation-help")!.click());

            expect(controllers.getController<IPanelController>(IPanelController).open).toBe("dictation");
        });

        it("leaves dictation's help out where the host turns dictation off", () => {
            const { container, controllers } = mount({ optionRules: { dictation: { enabled: false } } });

            act(() => controllers.getController<IDictationController>(IDictationController).setRecognizer(fakeRecognizer().recognizer));

            expect(container.querySelector("#status-bar-dictation-help")).toBeNull();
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

        it("checks the report when the count is clicked, and shows what the check found", () => {
            // a fake holds no fields, so marking the issues on them leaves it as it is
            const { container, controllers, text } = mount({ form: fakeForm({ validate(this: FormModel<any>) { return this; } }) });
            act(() => { controllers.getRulesController(new RuleCollection([])); });

            act(() => container.querySelector<HTMLButtonElement>("#status-bar-issues")!.click());

            expect(text()).toContain("No issues");
        });
    });

    describe("its comments", () => {
        /** A crash report in review, which a reviewer comments on. */
        const inReview = (members: Partial<FormModel<any>> = {}) => fakeForm({ mode: "reviewable", status: "inReview", ...members });

        it("counts a reviewer's open comments, from the first", () => {
            const { controllers, text } = mount({ form: inReview(), role: "reviewer" });
            expect(text()).toContain("0 open");

            act(() => controllers.getController<IReviewController>(IReviewController).load([comment]));

            expect(text()).toContain("1 open");
        });

        it("counts them for an author only once there is one to read", () => {
            const { container, controllers } = mount({ dataManager: keepsComments });
            expect(container.querySelector("#status-bar-review")).toBeNull();

            act(() => controllers.getController<IReviewController>(IReviewController).load([comment]));

            expect(container.querySelector("#status-bar-review")).not.toBeNull();
        });

        /** A citation never has comments, and the count opens the review panel, which only a crash report offers. */
        it("counts none on a citation, even for a reviewer", () => {
            expect(mount({ form: inReview({ type: "citation" }), role: "reviewer" }).container.querySelector("#status-bar-review")).toBeNull();
        });

        it("asks for the review panel when the count is clicked", () => {
            const { container, reviewService } = mount({ form: inReview(), role: "reviewer" });
            const toggled = vi.fn();
            reviewService.onTogglePanel(toggled);

            act(() => container.querySelector<HTMLButtonElement>("#status-bar-review")!.click());

            expect(toggled).toHaveBeenCalledOnce();
        });
    });

    describe("its details", () => {
        it("opens the report's details, and closes them again", () => {
            const { container, controllers } = mount();
            const click = () => act(() => container.querySelector<HTMLButtonElement>("#status-bar-details")!.click());
            const open = () => controllers.getController<IPanelController>(IPanelController).open;

            click();
            expect(open()).toBe("details");

            click();
            expect(open()).toBeUndefined();
        });

        it("leaves the details out where the host turns them off", () => {
            expect(mount({ optionRules: { details: { enabled: false } } }).container.querySelector("#status-bar-details")).toBeNull();
        });
    });
});
