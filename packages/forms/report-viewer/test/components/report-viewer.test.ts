import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { ValueListService } from "@forms/value-lists";
import { ViolationService } from "@forms/violations";
import { WorkflowService } from "@forms/workflow";

import { ReportViewer } from "../../src/components/report-viewer";
import { IInitialForm, IReportViewerDataManager, IReportViewerService, ReportViewerService } from "../../src/services/report-viewer";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";

// the form it renders once loaded is the report viewer form's own business, and is tested there
vi.mock("../../src/components/report-viewer-form", () => ({ ReportViewerForm: () => null }));

const identity = { name: "Fake Form", version: "1.0" };
const dataManager: IReportViewerDataManager = { read: async () => undefined };

/** Mounts the report viewer over the real service, its load answering a fake form or as it is told, and gives back what it was asked to load. */
async function mount(template?: string, load: () => Promise<IInitialForm> = async () => ({ catalogItem: fakeCatalogItem(), form: fakeForm(), reason: "open", Component: () => null })) {
    const reportViewerService = new ReportViewerService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService());
    const loadForm = vi.spyOn(reportViewerService, "loadForm").mockImplementation(load);
    const services = createServices(registration => registration.registerInstance(IReportViewerService, reportViewerService));

    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ReportViewer, { dataManager, identity, role: "author", template })));
    await settle();

    return { container, loadForm };
}

describe("ReportViewer", () => {
    it("opens the report the host holds when it is given no template", async () => {
        const { loadForm } = await mount();

        expect(loadForm).toHaveBeenCalledTimes(1);
        expect(loadForm).toHaveBeenCalledWith(identity, dataManager, "open", undefined);
    });

    it("starts a new report from the template it is given, in place of opening one", async () => {
        const { loadForm } = await mount("speeding");

        expect(loadForm).toHaveBeenCalledTimes(1);
        expect(loadForm).toHaveBeenCalledWith(identity, dataManager, "new", "speeding");
    });

    describe("a report that can't be opened", () => {
        it("says why in its place, in the words of what failed", async () => {
            const { container } = await mount(undefined, async () => { throw new Error("The host is unreachable."); });

            expect(container.querySelector(".f-banner--danger")!.textContent).toContain("The report could not be opened. The host is unreachable.");
        });

        it("says only that it couldn't be opened when the failure gives no reason", async () => {
            const { container } = await mount(undefined, () => Promise.reject(undefined));

            expect(container.querySelector(".f-banner--danger")!.textContent).toContain("Something went wrong while it was loading.");
        });

        it("tries again on Try again", async () => {
            const { container, loadForm } = await mount(undefined, async () => { throw new Error("offline"); });

            act(() => container.querySelector<HTMLButtonElement>("#report-viewer-retry")!.click());
            await settle();

            expect(loadForm).toHaveBeenCalledTimes(2);
        });
    });
});
