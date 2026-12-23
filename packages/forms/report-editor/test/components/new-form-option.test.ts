import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { IFormMapper, IFormVariant, ControllerManager, ControllerManagerContext, FormModel } from "@forms/core";
import { AuditRecord } from "@forms/feature-audit";
import { IReviewComment } from "@forms/feature-review";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { IModalService, INotificationService, ModalService, NotificationService } from "@forms/workbench";
import { WorkflowService } from "@forms/workflow";

import { NewFormOption } from "../../src/components/options/new-form-option";
import { IInitialForm, IReportEditorService, IReportTemplate, ReportEditorService } from "../../src/services/report-editor";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { cryptoKey } from "../fixtures/crypto-key";
import { dataManagerWith } from "../fixtures/data-manager";
import { fakeForm } from "../fixtures/fake-form";

/** What lets a report be saved at all, with somewhere to write it; the service's own save is not run here. */
const mapper: IFormMapper<FormModel<any>, object> = { extract: () => ({}), populate: form => form };

/** A form with the given id, dirtiness, revision and variants, whose next revision is the same form one on. */
function formAt(id: string, isDirty: boolean, revision = 0, variants: ReadonlyArray<IFormVariant> = []): FormModel<any> {
    return fakeForm({
        id, mapper, revision, variants,
        clean(this: FormModel<any>) { return this; }, getDefaultVariant: () => variants.find(variant => variant.isDefault), getIsDirty: () => isDirty, incrementRevision: () => formAt(id, isDirty, revision + 1, variants)
    });
}

const previousAudit: AuditRecord = { at: 1, form: { id: "form-2", name: "Fake Form", revision: 0, version: "1.0" }, id: "old-1", isDiagnostic: false, kind: "saved", role: "author" };
const previousComment: IReviewComment = { at: 1, author: { id: "9", name: "Lt. Osei" }, id: "old-c", isResolved: false, source: "reviewer", target: { level: "form" }, text: "Left over." };

/** What the service answers once it has loaded the given form. */
function initialForm(form: FormModel<any>, audit: ReadonlyArray<AuditRecord> = [], comments: ReadonlyArray<IReviewComment> = []): IInitialForm {
    return { audit, catalogItem: fakeCatalogItem(), comments, form, reason: "new", skippedSettings: [], Component: () => null };
}

const speeding: IReportTemplate = { id: "speeding", title: "Speeding, 15 over" };
const standard: IReportTemplate = { id: "standard", isDefault: true, title: "Standard" };

interface IMountOptions {
    readonly canSave?: boolean;
    readonly isDirty?: boolean;
    /** What the host lists as its templates; a host that lists none has no template store at all. */
    readonly readTemplates?: () => Promise<ReadonlyArray<IReportTemplate>>;
    /** The blank forms the form declares. */
    readonly variants?: ReadonlyArray<IFormVariant>;
}

function mount(options: IMountOptions = {}) {
    const { canSave = false, isDirty = false, readTemplates, variants } = options;
    const controllers = new ControllerManager();
    controllers.loadForm(formAt("form-1", isDirty, 0, variants));

    const loaded = initialForm(formAt("form-2", false), [previousAudit], [previousComment]);
    const reportEditorService = new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService());
    // loading resolves a form the catalog holds and saving writes through the host, both tested with the service
    const loadForm = vi.spyOn(reportEditorService, "loadForm").mockResolvedValue(loaded);
    const save = vi.spyOn(reportEditorService, "save").mockResolvedValue(undefined);
    const openForm = vi.spyOn(reportEditorService, "openForm");
    const modalService = new ModalService();
    const showConfirmModal = vi.spyOn(modalService, "showConfirmModal");
    const showModal = vi.spyOn(modalService, "showModal");
    const showSaveChangesModal = vi.spyOn(modalService, "showSaveChangesModal");
    const notificationService = new NotificationService();
    const clearNotifications = vi.spyOn(notificationService, "clearNotifications");
    const showNotification = vi.spyOn(notificationService, "showNotification");
    const services = createServices(registration => {
        registration.registerInstance(IModalService, modalService);
        registration.registerInstance(INotificationService, notificationService);
        registration.registerInstance(IReportEditorService, reportEditorService);
    });
    const dataManager = dataManagerWith({ ...(canSave ? { record: { write: async () => undefined } } : {}), ...(readTemplates ? { templates: { read: readTemplates } } : {}) });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(NewFormOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), dataManager, getBundle: vi.fn(), onError: vi.fn(), onSuccess: vi.fn(), showModal: vi.fn(), title: "Start a new report" }))));

    const click = async (): Promise<void> => { await act(async () => { container.querySelector<HTMLElement>("#new-form-button")!.click(); }); };

    /** The dialog the picker opened, and what it was given: the template it would be left on, and the actions under it. */
    const picker = () => {
        const options = showModal.mock.calls.at(-1)![0];
        const press = async (title: string): Promise<void> => { await act(async () => { await options.actions!.find(action => action.title === title)!.invoke(); }); };
        const choose = (template?: string, variant?: string): void => {
            const onChange = options.contentProps!.onChange;
            if (typeof onChange !== "function") {
                throw new Error("The picker was opened without an onChange.");
            }

            onChange({ template, variant });
        };

        return { cancel: () => press("Cancel"), choose, close: () => act(async () => { await options.close!.invoke(); }), contentProps: options.contentProps, start: () => press("Start"), title: options.title };
    };

    return { clearNotifications, click, controllers, dataManager, loaded, loadForm, picker, openForm, save, showConfirmModal, showModal, showNotification, showSaveChangesModal };
}

describe("NewFormOption", () => {
    describe("with nothing unsaved", () => {
        it("starts a new form straight away, asking the data manager for a new record", async () => {
            const { click, dataManager, loadForm } = mount();

            await click();

            expect(loadForm).toHaveBeenCalledWith({ name: "Fake Form", version: "1.0" }, dataManager, "new", undefined, undefined);
        });

        /** What was kept of the report on screen would otherwise hold the new report's numbers back, with no prompt to answer. */
        it("forgets what was kept of the report on screen before the new one loads", async () => {
            const { click, dataManager, loadForm } = mount();
            const deleteSnapshot = vi.fn(async () => undefined);
            Object.assign(dataManager, { snapshots: { maxAge: Infinity, delete: deleteSnapshot, getKey: async () => cryptoKey, read: async () => undefined, write: async () => undefined } });

            await click();

            expect(deleteSnapshot.mock.invocationCallOrder[0]).toBeLessThan(loadForm.mock.invocationCallOrder[0]);
        });

        it("has the service put the new form in place of the old, with what the host held for it", async () => {
            const { click, controllers, loaded, openForm } = mount();

            await click();

            expect(openForm).toHaveBeenCalledTimes(1);
            expect(openForm).toHaveBeenCalledWith(controllers, loaded);
        });

        /** "3 validation issue(s) found." was of the last report, not the blank one started in its place. */
        it("takes down the notifications once the new form is in place", async () => {
            const { clearNotifications, click, openForm } = mount();

            await click();

            expect(clearNotifications).toHaveBeenCalledTimes(1);
            expect(openForm.mock.invocationCallOrder[0]).toBeLessThan(clearNotifications.mock.invocationCallOrder[0]);
        });

        it("says why, and puts nothing in place, when the new form could not be started", async () => {
            const { clearNotifications, click, loadForm, openForm, showNotification } = mount();
            loadForm.mockRejectedValue(new Error("No such form."));

            await click();

            expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "No such form." });
            expect(openForm).not.toHaveBeenCalled();
            expect(clearNotifications).not.toHaveBeenCalled();
        });

        it("says why when the new form could not be put in place", async () => {
            const { click, openForm, showNotification } = mount();
            openForm.mockImplementation(() => { throw new Error("The form would not go in."); });

            await click();

            expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "The form would not go in." });
        });
    });

    describe("with unsaved changes the host cannot save", () => {
        it("asks before discarding them, and starts the new form only once confirmed", async () => {
            const { click, loadForm, showConfirmModal } = mount({ isDirty: true });

            await click();

            expect(showConfirmModal).toHaveBeenCalledTimes(1);
            expect(loadForm).not.toHaveBeenCalled();

            await act(async () => { await showConfirmModal.mock.calls[0][0].onConfirm(); });

            expect(loadForm).toHaveBeenCalledTimes(1);
        });
    });

    describe("with unsaved changes the host can save", () => {
        it("offers to save them, discard them or keep editing", async () => {
            const { click, loadForm, showSaveChangesModal } = mount({ canSave: true, isDirty: true });

            await click();

            expect(showSaveChangesModal).toHaveBeenCalledTimes(1);
            expect(loadForm).not.toHaveBeenCalled();
        });

        it("has the service save them, with the controllers and the data manager, and then starts the new form", async () => {
            const { click, controllers, dataManager, loadForm, save, showSaveChangesModal } = mount({ canSave: true, isDirty: true });

            await click();
            await act(async () => { await showSaveChangesModal.mock.calls[0][0].onSave(); });

            expect(save).toHaveBeenCalledWith(controllers, dataManager);
            expect(loadForm).toHaveBeenCalledTimes(1);
        });

        it("saves them before it starts the new form", async () => {
            const { click, loadForm, save, showSaveChangesModal } = mount({ canSave: true, isDirty: true });
            const order: Array<string> = [];
            save.mockImplementationOnce(async () => { order.push("save"); });
            loadForm.mockImplementationOnce(async () => { order.push("load"); return initialForm(formAt("form-2", false)); });

            await click();
            await act(async () => { await showSaveChangesModal.mock.calls[0][0].onSave(); });

            expect(order).toEqual(["save", "load"]);
        });

        it("does not start the new form, and lets the save's reason through, when the save fails", async () => {
            const { click, loadForm, save, showSaveChangesModal } = mount({ canSave: true, isDirty: true });
            save.mockRejectedValue(new Error("offline"));

            await click();

            await expect(act(async () => { await showSaveChangesModal.mock.calls[0][0].onSave(); })).rejects.toThrow("offline");
            expect(loadForm).not.toHaveBeenCalled();
        });

        it("starts the new form without saving when the changes are discarded", async () => {
            const { click, loadForm, save, showSaveChangesModal } = mount({ canSave: true, isDirty: true });

            await click();
            await act(async () => { await showSaveChangesModal.mock.calls[0][0].onDiscard(); });

            expect(save).not.toHaveBeenCalled();
            expect(loadForm).toHaveBeenCalledTimes(1);
        });
    });

    describe("with templates", () => {
        it("starts from the form's own default without asking when the host lists none", async () => {
            const { click, dataManager, loadForm, showModal } = mount({ readTemplates: async () => [] });

            await click();

            expect(showModal).not.toHaveBeenCalled();
            expect(loadForm).toHaveBeenCalledWith({ name: "Fake Form", version: "1.0" }, dataManager, "new", undefined, undefined);
        });

        it("starts from the host's default without asking when it is the only thing to start from", async () => {
            const { click, dataManager, loadForm, showModal } = mount({ readTemplates: async () => [standard] });

            await click();

            expect(showModal).not.toHaveBeenCalled();
            expect(loadForm).toHaveBeenCalledWith({ name: "Fake Form", version: "1.0" }, dataManager, "new", "standard", undefined);
        });

        it("asks what to start from, and starts nothing yet, when there is more than one thing", async () => {
            const { click, loadForm, picker, showModal } = mount({ readTemplates: async () => [speeding, standard] });

            await click();

            expect(showModal).toHaveBeenCalledTimes(1);
            expect(picker().title).toBe("Start a new report");
            expect(loadForm).not.toHaveBeenCalled();
        });

        it("offers the form's own default, and leaves it selected, when the host names no default of its own", async () => {
            const { click, picker } = mount({ readTemplates: async () => [speeding] });

            await click();

            expect(picker().contentProps).toMatchObject({ includeBlank: true, selected: { template: undefined }, templates: [speeding] });
        });

        it("leaves out the form's own default, and selects the host's, when the host names one", async () => {
            const { click, picker } = mount({ readTemplates: async () => [speeding, standard] });

            await click();

            expect(picker().contentProps).toMatchObject({ includeBlank: false, selected: { template: "standard" }, templates: [speeding, standard] });
        });

        it("starts from the template chosen when Start is pressed", async () => {
            const { click, dataManager, loadForm, picker } = mount({ readTemplates: async () => [speeding, standard] });

            await click();
            picker().choose("speeding");
            await picker().start();

            expect(loadForm).toHaveBeenCalledWith({ name: "Fake Form", version: "1.0" }, dataManager, "new", "speeding", undefined);
        });

        it("starts from the one it was left on when Start is pressed without choosing", async () => {
            const { click, dataManager, loadForm, picker } = mount({ readTemplates: async () => [speeding, standard] });

            await click();
            await picker().start();

            expect(loadForm).toHaveBeenCalledWith({ name: "Fake Form", version: "1.0" }, dataManager, "new", "standard", undefined);
        });

        it("starts from the form's own default when that is what was chosen", async () => {
            const { click, dataManager, loadForm, picker } = mount({ readTemplates: async () => [speeding] });

            await click();
            picker().choose("speeding");
            picker().choose(undefined);
            await picker().start();

            expect(loadForm).toHaveBeenCalledWith({ name: "Fake Form", version: "1.0" }, dataManager, "new", undefined, undefined);
        });

        it("has the service put the new form in place of the old once one is chosen", async () => {
            const { click, controllers, loaded, openForm, picker } = mount({ readTemplates: async () => [speeding, standard] });

            await click();
            await picker().start();

            expect(openForm).toHaveBeenCalledWith(controllers, loaded);
        });

        it("starts nothing, and leaves the form as it is, when Cancel is pressed", async () => {
            const { click, controllers, loadForm, openForm, picker } = mount({ readTemplates: async () => [speeding, standard] });
            const before = controllers.getFormController().form;

            await click();
            await picker().cancel();

            expect(loadForm).not.toHaveBeenCalled();
            expect(openForm).not.toHaveBeenCalled();
            expect(controllers.getFormController().form).toBe(before);
        });

        it("starts nothing when the dialog is closed", async () => {
            const { click, loadForm, picker } = mount({ readTemplates: async () => [speeding, standard] });

            await click();
            await picker().close();

            expect(loadForm).not.toHaveBeenCalled();
        });

        it("does not ask about unsaved changes when the picker is cancelled, since nothing is being replaced", async () => {
            const { click, picker, showConfirmModal, showSaveChangesModal } = mount({ isDirty: true, readTemplates: async () => [speeding, standard] });

            await click();
            await picker().cancel();

            expect(showConfirmModal).not.toHaveBeenCalled();
            expect(showSaveChangesModal).not.toHaveBeenCalled();
        });

        it("asks about unsaved changes only once a template is chosen, and starts from that template once they are dealt with", async () => {
            const { click, dataManager, loadForm, picker, showConfirmModal } = mount({ isDirty: true, readTemplates: async () => [speeding, standard] });

            await click();

            expect(showConfirmModal).not.toHaveBeenCalled();

            picker().choose("speeding");
            await picker().start();

            expect(showConfirmModal).toHaveBeenCalledTimes(1);
            expect(loadForm).not.toHaveBeenCalled();

            await act(async () => { await showConfirmModal.mock.calls[0][0].onConfirm(); });

            expect(loadForm).toHaveBeenCalledWith({ name: "Fake Form", version: "1.0" }, dataManager, "new", "speeding", undefined);
        });

        it("says so, and starts nothing, when the templates could not be listed", async () => {
            const { click, loadForm, showModal, showNotification } = mount({ readTemplates: async () => { throw new Error("offline"); } });

            await click();

            expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "The templates could not be loaded." });
            expect(showModal).not.toHaveBeenCalled();
            expect(loadForm).not.toHaveBeenCalled();
        });
    });

    describe("with blank forms of its own", () => {
        const court: IFormVariant = { id: "court", isDefault: true, title: "Court" };
        const trial: IFormVariant = { id: "trial", title: "Trial" };

        it("asks, with its default blank form selected, even when the host lists no templates", async () => {
            const { click, loadForm, picker } = mount({ variants: [court, trial] });

            await click();

            expect(picker().contentProps).toMatchObject({ includeBlank: false, selected: { template: undefined, variant: "court" }, templates: [], variants: [court, trial] });
            expect(loadForm).not.toHaveBeenCalled();
        });

        it("selects the blank form flagged as the default, though it is not the first", async () => {
            const { click, picker } = mount({ variants: [{ id: "court", title: "Court" }, { id: "trial", isDefault: true, title: "Trial" }] });

            await click();

            expect(picker().contentProps?.selected).toEqual({ template: undefined, variant: "trial" });
        });

        it("lays the host's default under the blank form picked, and leaves the default out of the list", async () => {
            const { click, dataManager, loadForm, picker } = mount({ readTemplates: async () => [speeding, standard], variants: [court, trial] });

            await click();

            expect(picker().contentProps).toMatchObject({ baseTemplate: "standard", templates: [speeding] });

            picker().choose("standard", "trial");
            await picker().start();

            expect(loadForm).toHaveBeenCalledWith({ name: "Fake Form", version: "1.0" }, dataManager, "new", "standard", "trial");
        });

        it("starts from a host template alone when that is what was chosen", async () => {
            const { click, dataManager, loadForm, picker } = mount({ readTemplates: async () => [speeding, standard], variants: [court, trial] });

            await click();
            picker().choose("speeding");
            await picker().start();

            expect(loadForm).toHaveBeenCalledWith({ name: "Fake Form", version: "1.0" }, dataManager, "new", "speeding", undefined);
        });
    });
});
