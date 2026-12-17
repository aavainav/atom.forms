import { act, createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { IModalOptions, IWorkflowStamp, ControllerManager, ControllerManagerContext } from "@forms/core";
import { IAuditController } from "@forms/feature-audit";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { WorkflowService } from "@forms/workflow";

import { ReportDataOption } from "../../src/components/options/report-data-option";
import { IReportDataTab } from "../../src/components/options/report-data-dialog";
import { IModalService, ModalService } from "../../src/services/modal";
import { INotificationService, NotificationService } from "../../src/services/notification";
import { IReportBundle, IReportEditorService, ReportEditorService } from "../../src/services/report-editor";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";

const bundle: IReportBundle = {
    audit: [{ at: 1, form: { id: "form-1", name: "Fake Form", revision: 0, version: "1.0" }, id: "a-1", isDiagnostic: false, kind: "saved", role: "author" }],
    comments: [{ at: 1, author: { id: "9", name: "Lt. Osei" }, id: "c-1", isResolved: false, source: "reviewer", target: { level: "form" }, text: "Needs a narrative." }],
    data: { name: "Fake Form", status: "draft", type: "none", version: "1.0" },
    exportedAt: 2,
    version: 1
};

function mount(held: IReportBundle = bundle) {
    const controllers = new ControllerManager();
    const form = fakeForm();
    controllers.loadForm(form);

    const reportEditorService = new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService());
    // the bundle is gathered by the service, and tested there; the dialog shows whatever it gathers
    const getBundle = vi.spyOn(reportEditorService, "getBundle").mockReturnValue(held);
    const modalService = new ModalService();
    const showModal = vi.spyOn(modalService, "showModal");
    const notificationService = new NotificationService();
    const showNotification = vi.spyOn(notificationService, "showNotification");
    const services = createServices(registration => {
        registration.registerInstance(IModalService, modalService);
        registration.registerInstance(INotificationService, notificationService);
        registration.registerInstance(IReportEditorService, reportEditorService);
    });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ReportDataOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), onError: vi.fn(), showModal: vi.fn(), title: "View report data" }))));

    act(() => container.querySelector<HTMLElement>("#report-data-button")!.click());

    const options = showModal.mock.calls[0][0];

    return { form, getBundle, options, showNotification, tabs: options.contentProps!.tabs as ReadonlyArray<IReportDataTab>, controllers };
}

const writeText = vi.fn();

beforeEach(() => {
    writeText.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
});

describe("ReportDataOption", () => {
    it("gathers the bundle for the form as it is when the option is clicked", () => {
        const { controllers, form, getBundle } = mount();

        expect(getBundle).toHaveBeenCalledWith(form, controllers);
    });

    it("opens a dialog with a tab for the report data, the audit history, the comments and all of it together", () => {
        const { options, tabs } = mount();

        expect(options.title).toBe("Report data");
        expect(options.size).toBe("xl");
        expect(tabs.map(tab => tab.title)).toEqual(["Report data", "Audit history", "Comments", "All data"]);
    });

    describe("the workflow tab", () => {
        const workflow: IWorkflowStamp = {
            history: [{ at: 5, by: { id: "9", name: "Lt. Osei" }, from: "draft", role: "reviewer", to: "issued", transition: "issue" }],
            id: "citation",
            version: "1"
        };
        const withWorkflow: IReportBundle = { ...bundle, data: { ...bundle.data, workflow } };

        it("is offered after the comments when the report has a workflow, with its id, version and history", () => {
            const { tabs } = mount(withWorkflow);

            expect(tabs.map(tab => tab.title)).toEqual(["Report data", "Audit history", "Comments", "Workflow", "All data"]);
            expect(tabs[3].json).toBe(JSON.stringify(workflow, null, 2));
        });

        it("is left out when the report has none, since it would only be empty", () => {
            expect(mount().tabs.map(tab => tab.title)).not.toContain("Workflow");
        });
    });

    describe("the all data tab", () => {
        it("is offered last, holding the whole bundle as a host is handed it by writeBundle", () => {
            const { tabs } = mount();

            expect(tabs.at(-1)).toMatchObject({ id: "all", title: "All data", json: JSON.stringify(bundle, null, 2) });
        });
    });

    describe("viewing", () => {
        it("is recorded when the dialog opens, on the tab it opens on", () => {
            const { controllers } = mount();

            expect(controllers.getController<IAuditController>(IAuditController).session.at(-1)).toMatchObject({ kind: "report-data-viewed", tab: "data" });
        });

        it("is recorded for each tab the dialog is moved to", () => {
            const { controllers, options, tabs } = mount();

            (options.contentProps!.onChange as (tab: IReportDataTab) => void)(tabs[2]);

            expect(controllers.getController<IAuditController>(IAuditController).session.at(-1)).toMatchObject({ kind: "report-data-viewed", tab: "comments" });
        });
    });

    it("formats each tab's data as indented json", () => {
        const { tabs } = mount();

        expect(tabs[0].json).toBe(JSON.stringify(bundle.data, null, 2));
        expect(tabs[1].json).toBe(JSON.stringify(bundle.audit, null, 2));
        expect(tabs[2].json).toBe(JSON.stringify(bundle.comments, null, 2));
    });

    describe("copy", () => {
        const copyAction = (options: IModalOptions) => options.actions!.find(action => action.title === "Copy")!;

        it("copies the tab the dialog opened on, and leaves the dialog open", async () => {
            const { options, showNotification, tabs } = mount();

            const result = await copyAction(options).invoke();

            expect(writeText).toHaveBeenCalledWith(tabs[0].json);
            expect(showNotification).toHaveBeenCalledWith({ type: "success", message: "Report data copied." });
            expect(result).toEqual({ result: false });
        });

        it("copies whichever tab the dialog last reported", async () => {
            const { options, showNotification, tabs } = mount();

            (options.contentProps!.onChange as (tab: IReportDataTab) => void)(tabs[2]);
            await copyAction(options).invoke();

            expect(writeText).toHaveBeenCalledWith(tabs[2].json);
            expect(showNotification).toHaveBeenCalledWith({ type: "success", message: "Comments copied." });
        });

        it("copies the all data tab like any other", async () => {
            const { options, showNotification, tabs } = mount();

            (options.contentProps!.onChange as (tab: IReportDataTab) => void)(tabs.at(-1)!);
            await copyAction(options).invoke();

            expect(writeText).toHaveBeenCalledWith(tabs.at(-1)!.json);
            expect(showNotification).toHaveBeenCalledWith({ type: "success", message: "All data copied." });
        });

        it("records the tab copied, once the copy has succeeded", async () => {
            const { controllers, options } = mount();

            await copyAction(options).invoke();

            expect(controllers.getController<IAuditController>(IAuditController).session.at(-1)).toMatchObject({ kind: "report-data-copied", tab: "data" });
        });

        it("records no copy when the browser refuses it", async () => {
            writeText.mockRejectedValue(new Error("Denied."));
            const { controllers, options } = mount();

            await copyAction(options).invoke();

            expect(controllers.getController<IAuditController>(IAuditController).session.map(record => record.kind)).not.toContain("report-data-copied");
        });

        it("says so when the browser refuses the copy", async () => {
            writeText.mockRejectedValue(new Error("Denied."));
            const { options, showNotification } = mount();

            await copyAction(options).invoke();

            expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "Denied." });
        });
    });

    it("closes from its close action and its header", async () => {
        const { options } = mount();

        expect(await options.actions!.find(action => action.title === "Close")!.invoke()).toEqual({ result: true });
        expect(await options.close!.invoke()).toEqual({ result: true });
    });
});
