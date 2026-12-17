import { act, createElement, createRef, Ref } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { FormCatalogService } from "@forms/catalog";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { WorkflowService } from "@forms/workflow";

import { ReportEditor } from "../../src/components/report-editor";
import { IReportEditorComponent } from "../../src/components/report-editor-workbench";
import { IInitialForm, IReportEditorDataManager, IReportEditorService, ReportEditorService } from "../../src/services/report-editor";
import { IReportEditorSetup } from "../../src/setup";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";
import { fakeSetup } from "../fixtures/setup";

/** What the test reads off the props the workbench is handed. */
interface IWorkbenchProps {
    readonly ref?: Ref<IReportEditorComponent>;
    readonly setup: IReportEditorSetup;
}

/** What a test mounts the report editor with. */
interface IMountOptions {
    readonly load?: () => Promise<IInitialForm>;
    readonly ref?: Ref<IReportEditorComponent>;
    readonly template?: string;
}

// what the workbench does once loaded is its own business, and is tested there; only what it's handed is read here
const { reportEditorWorkbench } = vi.hoisted(() => ({ reportEditorWorkbench: vi.fn((_props: IWorkbenchProps) => null) }));
vi.mock("../../src/components/report-editor-workbench", () => ({ ReportEditorWorkbench: reportEditorWorkbench }));

const identity = { name: "Fake Form", version: "1.0" };
const dataManager: IReportEditorDataManager = { read: async () => undefined };

/** Mounts the report editor over the real service, its load answering a fake form or as it is told, and gives back what it was asked to load. */
async function mount({ load = async () => ({ catalogItem: fakeCatalogItem(), form: fakeForm(), reason: "open", skippedSettings: [], Component: () => null }), ref, template }: IMountOptions = {}) {
    const reportEditorService = new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService());
    const loadForm = vi.spyOn(reportEditorService, "loadForm").mockImplementation(load);
    const setup = fakeSetup(createServices(registration => registration.registerInstance(IReportEditorService, reportEditorService)));

    const { container } = mountElement(createElement(ReportEditor, { dataManager, identity, ref, role: "author", setup, template }));
    await settle();

    return { container, loadForm, setup };
}

describe("ReportEditor", () => {
    it("opens the report the host holds when it is given no template", async () => {
        const { loadForm } = await mount();

        expect(loadForm).toHaveBeenCalledTimes(1);
        expect(loadForm).toHaveBeenCalledWith(identity, dataManager, "open", undefined);
    });

    it("starts a new report from the template it is given, in place of opening one", async () => {
        const { loadForm } = await mount({ template: "speeding" });

        expect(loadForm).toHaveBeenCalledTimes(1);
        expect(loadForm).toHaveBeenCalledWith(identity, dataManager, "new", "speeding");
    });

    it("hands its ref to the report it shows, where the host reaches save and the rest", async () => {
        const ref = createRef<IReportEditorComponent>();

        await mount({ ref });

        expect(reportEditorWorkbench.mock.lastCall![0].ref).toBe(ref);
    });

    it("hands its setup to the workbench, which gives its services to everything inside", async () => {
        const { setup } = await mount();

        expect(reportEditorWorkbench.mock.lastCall![0].setup).toBe(setup);
    });

    describe("a report that can't be opened", () => {
        it("says why in its place, in the words of what failed", async () => {
            const { container } = await mount({ load: async () => { throw new Error("The host is unreachable."); } });

            expect(container.querySelector(".f-banner--danger")!.textContent).toContain("The report could not be opened. The host is unreachable.");
        });

        it("says only that it couldn't be opened when the failure gives no reason", async () => {
            const { container } = await mount({ load: () => Promise.reject(undefined) });

            expect(container.querySelector(".f-banner--danger")!.textContent).toContain("Something went wrong while it was loading.");
        });

        it("tries again on Try again", async () => {
            const { container, loadForm } = await mount({ load: async () => { throw new Error("offline"); } });

            act(() => container.querySelector<HTMLButtonElement>("#report-editor-retry")!.click());
            await settle();

            expect(loadForm).toHaveBeenCalledTimes(2);
        });
    });
});
