import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { withChanges, IActor, ILayoutController, ControllerManager, ControllerManagerContext, FormModel, ReportRole, RuleIssueCollection, RuleIssueSeverity } from "@forms/core";
import { IReviewComment, IReviewController } from "@forms/feature-review";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { IWorkflowService, WorkflowService } from "@forms/workflow";

import { WorkflowActions } from "../../src/components/workflow/workflow-actions";
import { ISaveController } from "../../src/controllers/save-controller";
import { IModalService, ModalService } from "../../src/services/modal";
import { INotificationService, NotificationService } from "../../src/services/notification";
import { IReportEditorDataManager, IReportEditorService, ReportEditorService, ReportNotKeptError } from "../../src/services/report-editor";
import { IValidationService, ValidationService } from "../../src/services/validation";
import { issueSaying } from "../fixtures/validation-issues";
import { WorkflowFakeForm } from "../fixtures/workflow-form";

const officer: IActor = { id: "officer-1", name: "Officer One" };

const comment: IReviewComment = { at: 1, author: { id: "reviewer-1", name: "Reviewer One" }, id: "c-1", isResolved: false, source: "reviewer", target: { level: "form" }, text: "Needs a narrative." };

function issueOf(severity: RuleIssueSeverity): RuleIssueCollection {
    return new RuleIssueCollection([issueSaying("Bad.", severity)]);
}

interface IMountOptions {
    /** The host's numbers; without it the host numbers nothing. */
    readonly assignNumber?: IReportEditorDataManager<any>["assignNumber"];
    readonly canSave?: boolean;
    readonly form?: FormModel<any>;
    /** Whether the report was read from a record the host kept, rather than started and never saved -- the default. */
    readonly isLoaded?: boolean;
    readonly issues?: RuleIssueCollection;
    /** How the user stands to the report: its author unless said otherwise. */
    readonly role?: ReportRole;
    readonly user?: IActor | null;
}

async function mount(options: IMountOptions = {}) {
    const { assignNumber, canSave = true, isLoaded = false, issues = new RuleIssueCollection(), role = "author", user = officer } = options;
    const form = options.form ?? await new WorkflowFakeForm().initialize();
    const controllers = new ControllerManager();
    controllers.setRole(role);
    controllers.setArrival(isLoaded
        ? { kind: "loaded", formId: form.id ?? "", auditRecords: 0, comments: 0, transitions: 0 }
        : { kind: "started", formId: form.id ?? "", reason: "new" });
    controllers.loadForm(form);

    const dataManager: IReportEditorDataManager<any> = { assignNumber, read: async () => undefined };
    const modalService = new ModalService();
    const showConfirmModal = vi.spyOn(modalService, "showConfirmModal");
    const notificationService = new NotificationService();
    const showNotification = vi.spyOn(notificationService, "showNotification");
    // the service keeps and moves the report, and is tested on its own; what is asked of it, and what it answers, is all the component sees
    const reportEditorService = new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService());
    vi.spyOn(reportEditorService, "canSaveForm").mockReturnValue(canSave);
    const save = vi.spyOn(reportEditorService, "save").mockResolvedValue(undefined);
    const transition = vi.spyOn(reportEditorService, "transition").mockResolvedValue(undefined);
    // likewise what the rules find
    const validationService = new ValidationService();
    const validate = vi.spyOn(validationService, "validate").mockReturnValue(issues);
    const services = createServices(registration => {
        registration.registerInstance(IModalService, modalService);
        registration.registerInstance(INotificationService, notificationService);
        registration.registerInstance(IReportEditorService, reportEditorService);
        registration.registerInstance(IValidationService, validationService);
        registration.registerInstance(IWorkflowService, new WorkflowService());
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(WorkflowActions, { dataManager, user: user ?? undefined }))));

    return {
        button: (id: string) => container.querySelector<HTMLButtonElement>(`#workflow-${id}-button`),
        buttonIds: () => Array.from(container.querySelectorAll("button[id^='workflow-']")).map(button => button.id),
        click: (id: string) => act(() => container.querySelector<HTMLButtonElement>(`#workflow-${id}-button`)!.click()),
        confirm: async () => act(async () => showConfirmModal.mock.calls[0][0].onConfirm()),
        controllers,
        dataManager,
        actions: () => container.querySelector(".f-toolbar__group--end"),
        issues,
        save,
        saveButton: () => container.querySelector<HTMLButtonElement>("#save-button"),
        showConfirmModal,
        showNotification,
        tooltip: (id: string) => container.querySelector<HTMLElement>(`#workflow-${id}-button`)!.closest("[data-bs-toggle=tooltip]")?.getAttribute("data-bs-original-title") ?? undefined,
        transition,
        validate
    };
}

/** A form as a reviewer finds it: submitted, and open to review. */
async function inReview(): Promise<FormModel<any>> {
    return (await new WorkflowFakeForm().initialize()).setStatus("inReview").setMode("reviewable");
}

/** The same form, with no workflow -- as a form family that never declared one would be. */
function withoutWorkflow(form: FormModel<any>): FormModel<any> {
    return Object.assign(Object.create(Object.getPrototypeOf(form)), form, { workflow: undefined });
}

describe("WorkflowActions", () => {
    describe("the actions", () => {
        it("are not rendered for a form that has no workflow and cannot be saved", async () => {
            const form = withoutWorkflow(await new WorkflowFakeForm().initialize());

            expect((await mount({ canSave: false, form })).actions()).toBeNull();
        });

        it("are rendered for a saveable form even without a workflow", async () => {
            const form = withoutWorkflow(await new WorkflowFakeForm().initialize());

            expect((await mount({ form })).actions()).not.toBeNull();
        });
    });

    describe("the buttons", () => {
        it("has one for each transition the form can make now", async () => {
            expect((await mount()).buttonIds()).toEqual(["workflow-submit-button"]);
            expect((await mount({ form: await inReview(), user: officer })).buttonIds()).toEqual(["workflow-approve-button", "workflow-reject-button"]);
        });

        it("has none when the form can make none, as a form that is only being viewed cannot", async () => {
            const form = (await new WorkflowFakeForm().initialize()).setMode("viewable");

            expect((await mount({ form })).buttonIds()).toEqual([]);
        });

        it("follows the form as it moves, without being remounted", async () => {
            const { buttonIds, controllers } = await mount();

            act(() => controllers.getFormController().update({ update: form => form.setStatus("inReview").setMode("reviewable") }));

            expect(buttonIds()).toEqual(["workflow-approve-button", "workflow-reject-button"]);
        });
    });

    describe("the save button", () => {
        /** What each fake form holds, since a fake form has no fields to hold it. */
        const typed = new WeakMap<FormModel<any>, string>();

        /** A clean form whose mapper reads what was typed into it, so an edit makes it dirty. */
        async function editable(): Promise<FormModel<any>> {
            WorkflowFakeForm.mapper = { extract: form => ({ name: "Fake", status: "draft", type: "none", typed: typed.get(form) ?? "", version: "1.0" }), populate: async form => form };
            const form = (await new WorkflowFakeForm().initialize()).clean();
            WorkflowFakeForm.mapper = undefined;

            return form;
        }

        /** Types into the form, as an edit does. */
        const edit = (controllers: ControllerManager): void => act(() => controllers.getFormController().update({
            update: form => {
                const next = withChanges(form, {});
                typed.set(next, "Dana");
                return next;
            }
        }));

        /** The tooltip the save button is wrapped in. */
        const tooltipOf = (button: HTMLButtonElement | null): string | null | undefined => button?.closest("[data-bs-toggle=tooltip]")?.getAttribute("data-bs-original-title");

        it("is shown for a form that can be saved", async () => {
            expect((await mount()).saveButton()).not.toBeNull();
        });

        it.each<ReportRole>(["reviewer", "viewer"])("is not shown to a %s, who has nothing of their own to save", async role => {
            expect((await mount({ role })).saveButton()).toBeNull();
        });

        it.each<[string, () => Promise<FormModel<any>>]>([
            ["a report in review", async () => inReview()],
            ["a report its workflow has closed", async () => (await new WorkflowFakeForm().initialize()).setStatus("approved").setMode("viewable")]
        ])("is not shown for %s, which cannot be edited", async (_, form) => {
            expect((await mount({ form: await form() })).saveButton()).toBeNull();
        });

        it("is shown for a report sent back to its author, which can be edited again", async () => {
            const form = (await new WorkflowFakeForm().initialize()).setStatus("rejected");

            expect((await mount({ form })).saveButton()).not.toBeNull();
        });

        it("is disabled, saying so, for a kept report with no changes, and enabled once it is edited", async () => {
            const { controllers, saveButton } = await mount({ form: await editable(), isLoaded: true });

            expect(saveButton()!.disabled).toBe(true);
            expect(tooltipOf(saveButton())).toBe("No changes to save");

            edit(controllers);

            expect(saveButton()!.disabled).toBe(false);
            expect(tooltipOf(saveButton())).toBe("Save");
        });

        it("is enabled for a report started and never saved, even untouched", async () => {
            expect((await mount({ form: await editable() })).saveButton()!.disabled).toBe(false);
        });

        it("is disabled again once a save leaves the report clean", async () => {
            const { controllers, saveButton } = await mount({ form: await editable() });

            act(() => controllers.getFormController().update({ update: form => form.incrementRevision().clean() }));

            expect(saveButton()!.disabled).toBe(true);
        });

        it("is not shown for a form that cannot be saved", async () => {
            expect((await mount({ canSave: false })).saveButton()).toBeNull();
        });

        it("has the report saved through the service, with its controllers and the data manager, and tells the user", async () => {
            const { controllers, dataManager, save, saveButton, showNotification } = await mount();

            await act(async () => saveButton()!.click());

            expect(save).toHaveBeenCalledTimes(1);
            expect(save).toHaveBeenCalledWith(controllers, dataManager);
            expect(showNotification).toHaveBeenCalledWith({ type: "success", message: "Report saved." });
        });

        it("says that what was typed while it saved isn't saved yet, when the report still has changes after the save", async () => {
            const { controllers, save, saveButton, showNotification } = await mount({ form: await editable() });
            // typed while the write was under way, so the report still reads unsaved once it is done
            save.mockImplementationOnce(async () => {
                controllers.getFormController().update({
                    update: form => {
                        const next = withChanges(form, {});
                        typed.set(next, "Dana");
                        return next;
                    }
                });
            });

            await act(async () => saveButton()!.click());

            expect(showNotification).toHaveBeenCalledWith({ type: "success", message: "Report saved. Changes made while saving aren't saved yet." });
        });

        it("is disabled, saying so, while a save is under way, and enabled again once it is done", async () => {
            const { controllers, saveButton } = await mount({ form: await editable() });
            let finish: () => void = () => undefined;
            const writing = new Promise<void>(resolve => { finish = resolve; });
            let saved: Promise<void> = Promise.resolve();

            act(() => { saved = controllers.getController<ISaveController>(ISaveController).run(() => writing); });

            expect(saveButton()!.disabled).toBe(true);
            expect(tooltipOf(saveButton())).toBe("Saving...");

            await act(async () => {
                finish();
                await saved;
            });

            expect(saveButton()!.disabled).toBe(false);
            expect(tooltipOf(saveButton())).toBe("Save");
        });

        it("says why, and does not say it saved, when it fails", async () => {
            const { save, saveButton, showNotification } = await mount();
            save.mockRejectedValueOnce(new Error("The server is down."));

            await act(async () => saveButton()!.click());

            expect(showNotification).toHaveBeenCalledTimes(1);
            expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "The server is down." });
        });

        it("says each of the host's reasons, as it worded them, when the host didn't keep the report", async () => {
            const { save, saveButton, showNotification } = await mount();
            save.mockRejectedValueOnce(new ReportNotKeptError([
                { kind: "numbers-in-use", message: "Ticket number T-41 has already been used.", numbers: ["T-41"] },
                { kind: "host", message: "The court is closed that day." }
            ]));

            await act(async () => saveButton()!.click());

            expect(showNotification.mock.calls.map(([notification]) => notification)).toEqual([
                { type: "danger", message: "Ticket number T-41 has already been used." },
                { type: "danger", message: "The court is closed that day." }
            ]);
        });

        it("says the report could not be saved when it fails without a reason", async () => {
            const { save, saveButton, showNotification } = await mount();
            save.mockRejectedValueOnce("offline");

            await act(async () => saveButton()!.click());

            expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "The report could not be saved." });
        });
    });

    describe("without a user", () => {
        it("disables every button, and says why", async () => {
            const { button, tooltip } = await mount({ user: null });

            expect(button("submit")!.disabled).toBe(true);
            expect(tooltip("submit")).toBe("Say who is using the report before making this change.");
        });

        it("makes no transition when one is clicked", async () => {
            const { click, showConfirmModal, validate } = await mount({ user: null });

            click("submit");

            expect(validate).not.toHaveBeenCalled();
            expect(showConfirmModal).not.toHaveBeenCalled();
        });
    });

    describe("a report waiting for a number", () => {
        /** The workflow fake has no box the host numbers, so the form saying it is waiting stands in for one. */
        async function waiting(isGiven: boolean) {
            const mounted = await mount({ assignNumber: async () => "T-41" });
            const formController = mounted.controllers.getFormController();
            vi.spyOn(formController.form, "getUnassignedNumbers").mockReturnValue(["Ticket number"]);
            const fillNumbers = vi.spyOn(formController, "fillNumbers").mockResolvedValue(isGiven);

            return { ...mounted, fillNumbers };
        }

        it("asks for the number again before the move, and carries on once it is given", async () => {
            const { click, fillNumbers, showConfirmModal, validate } = await waiting(true);

            click("submit");
            await act(async () => undefined);

            expect(fillNumbers).toHaveBeenCalledOnce();
            expect(validate).toHaveBeenCalled();
            expect(showConfirmModal).toHaveBeenCalledTimes(1);
        });

        it("doesn't move, saying why, when the host can't give it", async () => {
            const { click, showConfirmModal, showNotification, validate } = await waiting(false);

            click("submit");
            await act(async () => undefined);

            expect(validate).not.toHaveBeenCalled();
            expect(showConfirmModal).not.toHaveBeenCalled();
            expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "A number could not be assigned to this report." });
        });

        it("asks for nothing when the report holds its numbers", async () => {
            const { click, controllers } = await mount({ assignNumber: async () => "T-41" });
            const fillNumbers = vi.spyOn(controllers.getFormController(), "fillNumbers");

            click("submit");

            expect(fillNumbers).not.toHaveBeenCalled();
        });

        it("asks for nothing when the host numbers nothing", async () => {
            const { click, controllers } = await mount();
            vi.spyOn(controllers.getFormController().form, "getUnassignedNumbers").mockReturnValue(["Ticket number"]);
            const fillNumbers = vi.spyOn(controllers.getFormController(), "fillNumbers");

            click("submit");

            expect(fillNumbers).not.toHaveBeenCalled();
        });
    });

    describe("a transition that needs an open comment", () => {
        it("is disabled until one is open, and says what to do", async () => {
            const { button, tooltip } = await mount({ form: await inReview() });

            expect(button("reject")!.disabled).toBe(true);
            expect(tooltip("reject")).toBe("Add a comment first, so the author knows what to fix.");
            expect(button("approve")!.disabled).toBe(false);
        });

        it("is enabled once a comment is open, without being remounted", async () => {
            const { button, controllers } = await mount({ form: await inReview() });

            act(() => controllers.getController<IReviewController>(IReviewController).load([comment]));

            expect(button("reject")!.disabled).toBe(false);
        });

        it("is disabled again when the comment is resolved", async () => {
            const { button, controllers } = await mount({ form: await inReview() });

            act(() => controllers.getController<IReviewController>(IReviewController).load([comment]));
            act(() => controllers.getController<IReviewController>(IReviewController).load([{ ...comment, isResolved: true }]));

            expect(button("reject")!.disabled).toBe(true);
        });
    });

    describe("approving", () => {
        it("is disabled while a comment is open, and enabled once it is resolved, without being remounted", async () => {
            const { button, controllers, tooltip } = await mount({ form: await inReview() });

            act(() => controllers.getController<IReviewController>(IReviewController).load([comment]));

            expect(button("approve")!.disabled).toBe(true);
            expect(tooltip("approve")).toBe("Resolve every open comment first.");

            act(() => controllers.getController<IReviewController>(IReviewController).load([{ ...comment, isResolved: true }]));

            expect(button("approve")!.disabled).toBe(false);
        });
    });

    describe("making a transition", () => {
        it("validates the report first, and does not ask to confirm while it holds an error", async () => {
            const { click, controllers, showConfirmModal, showNotification, validate } = await mount({ issues: issueOf(RuleIssueSeverity.error) });

            click("submit");

            expect(validate).toHaveBeenCalledWith(controllers);
            expect(showConfirmModal).not.toHaveBeenCalled();
            expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: '1 validation issue(s) must be fixed before "Submit for review".' });
        });

        it("asks to confirm once the report is valid, saying where the status is going", async () => {
            const { click, showConfirmModal } = await mount();

            click("submit");

            expect(showConfirmModal).toHaveBeenCalledTimes(1);
            expect(showConfirmModal.mock.calls[0][0]).toMatchObject({
                confirmText: "Submit for review",
                message: "The report will move from draft to in review. Continue?",
                title: "Submit for review"
            });
        });

        describe("in the wizard layout", () => {
            /** The review lists everything in the way, each with Fix. */
            it("goes to the review when an error stops it, still saying why", async () => {
                const { click, controllers, showNotification } = await mount({ issues: issueOf(RuleIssueSeverity.error) });
                controllers.getController<ILayoutController>(ILayoutController).setLayout("wizard");
                const backToReview = vi.spyOn(controllers.getController<ILayoutController>(ILayoutController), "backToReview");

                click("submit");

                expect(backToReview).toHaveBeenCalledOnce();
                expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: '1 validation issue(s) must be fixed before "Submit for review".' });
            });

            it("stays put for a warning, which stops nothing", async () => {
                const { click, controllers, showConfirmModal } = await mount({ issues: issueOf(RuleIssueSeverity.warning) });
                controllers.getController<ILayoutController>(ILayoutController).setLayout("wizard");
                const backToReview = vi.spyOn(controllers.getController<ILayoutController>(ILayoutController), "backToReview");

                click("submit");

                expect(backToReview).not.toHaveBeenCalled();
                expect(showConfirmModal).toHaveBeenCalledTimes(1);
            });
        });

        /** The validation panel already lists what is in the way. */
        it("leaves the layout where it is on paper when an error stops it", async () => {
            const { click, controllers } = await mount({ issues: issueOf(RuleIssueSeverity.error) });
            const backToReview = vi.spyOn(controllers.getController<ILayoutController>(ILayoutController), "backToReview");

            click("submit");

            expect(backToReview).not.toHaveBeenCalled();
        });

        it("is not stopped by a warning", async () => {
            const { click, showConfirmModal } = await mount({ issues: issueOf(RuleIssueSeverity.warning) });

            click("submit");

            expect(showConfirmModal).toHaveBeenCalledTimes(1);
        });

        it("makes no transition until it is confirmed", async () => {
            const { click, transition } = await mount();

            click("submit");

            expect(transition).not.toHaveBeenCalled();
        });

        it("makes no transition when the user cancels", async () => {
            const { click, showConfirmModal, transition } = await mount();

            click("submit");
            await act(async () => showConfirmModal.mock.calls[0][0].onCancel());

            expect(transition).not.toHaveBeenCalled();
        });

        describe("once confirmed", () => {
            it("has the service make it, with the report's controllers, who is making it, what validation found and the data manager", async () => {
                const { click, confirm, controllers, dataManager, issues, transition } = await mount();
                click("submit");

                await confirm();

                expect(transition).toHaveBeenCalledTimes(1);
                expect(transition).toHaveBeenCalledWith(controllers, "submit", officer, issues, dataManager);
            });

            it("tells the user it is done", async () => {
                const { click, confirm, showNotification } = await mount();
                click("submit");

                await confirm();

                expect(showNotification).toHaveBeenCalledWith({ type: "success", message: "Submit for review complete." });
            });

            it("says why, and does not say it is done, when the service refuses it", async () => {
                const { click, confirm, showNotification, transition } = await mount({ form: await inReview() });
                transition.mockRejectedValueOnce(new Error('"approve" cannot be made while a comment is open.'));
                click("approve");

                await confirm();

                expect(showNotification).toHaveBeenCalledTimes(1);
                expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: '"approve" cannot be made while a comment is open.' });
            });

            it("says the host's reason, and not that it is done, when the host didn't keep the moved report", async () => {
                const { click, confirm, showNotification, transition } = await mount();
                transition.mockRejectedValueOnce(new ReportNotKeptError([{ kind: "host", message: "The court is closed that day." }]));
                click("submit");

                await confirm();

                expect(showNotification).toHaveBeenCalledTimes(1);
                expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "The court is closed that day." });
            });

            it("says it could not be made when the service fails without a reason", async () => {
                const { click, confirm, showNotification, transition } = await mount();
                transition.mockRejectedValueOnce("offline");
                click("submit");

                await confirm();

                expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "Submit for review could not be made." });
            });
        });
    });
});
