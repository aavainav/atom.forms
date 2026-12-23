import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { IModalOptions, IPrefillCandidate, IReportPrefill, ControllerManager, ControllerManagerContext, CrashForm } from "@forms/core";
import { IChildForm, IChildReportStore } from "@forms/feature-create-report";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { WorkflowService } from "@forms/workflow";

import { CreateReportPanel } from "../../src/components/panel/create-report-panel";
import { IReportEditorService, ReportEditorService } from "../../src/services/report-editor";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { createChildFormCatalog, numberedCitation, plainWarning } from "../fixtures/child-forms";
import { dataManagerWith } from "../fixtures/data-manager";
import { fakeCrashForm } from "../fixtures/fake-form";

const candidates: ReadonlyArray<IPrefillCandidate> = [{ formPageId: "page-1", pageId: "person-a", title: "Person 1: DANA WHITFIELD" }];

const prefill: IReportPrefill = {
    source: { identity: { name: "Demo Crash", version: "2026-10" }, id: "crash-1", pageId: "person-a", reportNumber: "DCR-0001" },
    person: { firstName: "DANA", lastName: "WHITFIELD" },
    incident: {}
};

const citation: IChildForm = { identity: numberedCitation };
const warning: IChildForm = { identity: plainWarning };

/** A saved crash report with one person a report can be written for. */
function crash(): CrashForm<any> {
    return fakeCrashForm({ revision: 1, getPrefillCandidates: () => candidates, getPrefill: () => prefill });
}

/** The panel over the crash, against the real report editor service, for a host that deals T-41 and keeps the reports started from it, unless it has nowhere to keep them. */
function mount(childReports: IChildReportStore | null = { create: vi.fn(async () => undefined), forms: [citation] }) {
    const controllers = new ControllerManager();
    controllers.loadForm(crash());

    const services = createServices(registration => {
        registration.registerInstance(IReportEditorService, new ReportEditorService(createChildFormCatalog(), new ValueListService(), new ViolationService(), new WorkflowService()));
    });

    const onClose = vi.fn();
    const onError = vi.fn();
    const onSuccess = vi.fn();
    const showModal = vi.fn<(options: IModalOptions) => void>();
    const dataManager = dataManagerWith({ childReports, numbers: { assign: vi.fn(async () => "T-41") } });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(CreateReportPanel, {
        catalogItem: fakeCatalogItem(),
        dataManager,
        getBundle: vi.fn(),
        isPanelOffered: () => true,
        onClose,
        onError,
        onSuccess,
        showModal,
        showPanel: vi.fn()
    }))));

    const create = () => container.querySelector<HTMLButtonElement>("#create-report-confirm-button")!;
    /** Clicks Create and confirms in the modal it asks with. */
    const createAndConfirm = async (): Promise<void> => {
        act(() => create().click());
        await act(async () => { await showModal.mock.calls[0][0].actions!.find(action => action.title === "Create")!.invoke(); });
        await settle();
    };

    return { container, create, createAndConfirm, dataManager, onClose, onError, onSuccess };
}

describe("CreateReportPanel", () => {
    it("hands the panel the forms the host offers", () => {
        const { container } = mount({ create: vi.fn(async () => undefined), forms: [citation, warning] });

        expect(container.querySelector("#create-report-form-0")!.textContent).toBe("Numbered Citation");
        expect(container.querySelector("#create-report-form-1")!.textContent).toBe("Plain Warning");
    });

    it("has the report editor build and number the report, and the host keep it", async () => {
        const { createAndConfirm, dataManager, onClose, onError, onSuccess } = mount();

        await createAndConfirm();

        expect(onError).not.toHaveBeenCalled();
        expect(dataManager.childReports?.create).toHaveBeenCalledWith(expect.objectContaining({ name: "Numbered Citation" }), expect.objectContaining({ identity: numberedCitation, pageId: "person-a", reportNumber: "T-41" }));
        expect(onSuccess).toHaveBeenCalledWith("A Numbered Citation for DANA WHITFIELD was created with ticket number #T-41.");
        expect(onClose).toHaveBeenCalled();
    });

    it("offers nothing to create for a host with nowhere to keep it", () => {
        expect(mount(null).create().disabled).toBe(true);
    });
});
