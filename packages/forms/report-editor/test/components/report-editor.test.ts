import { act, createElement, createRef, ReactNode, Ref } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { useService } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { IActor, FormMode, ReportRole } from "@forms/core";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { WorkflowService } from "@forms/workflow";

import { ReportEditor } from "../../src/components/report-editor";
import { IReportEditorComponent } from "../../src/components/report-editor-contents";
import { IInitialForm, IReportEditorDataManager, IReportEditorService, ReportEditorService } from "../../src/services/report-editor";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";
import { fakeSetup } from "../fixtures/setup";

/** What the test reads off the props the report's contents are handed. */
interface IContentsProps {
    /** Where the host reaches the report. */
    readonly ref?: Ref<IReportEditorComponent>;
}

/** What the test reads off the props the provider is handed. */
interface IProviderProps {
    /** What it draws once the report is in. */
    readonly children?: ReactNode;
    /** The report loaded. */
    readonly initialForm: IInitialForm;
    /** The mode it is opened in. */
    readonly mode: FormMode;
    /** How the user stands to it. */
    readonly role: ReportRole;
    /** Who is using it. */
    readonly user?: IActor;
}

/** What a test mounts the report editor with. */
interface IMountOptions {
    readonly load?: () => Promise<IInitialForm>;
    readonly ref?: Ref<IReportEditorComponent>;
    readonly template?: string;
}

// what the provider and the contents do once loaded is their own business, and is tested there; only what they're handed is read here
const { reportEditorContents, reportProvider } = vi.hoisted(() => ({
    reportEditorContents: vi.fn((_props: IContentsProps) => null),
    // draws what it holds, as the real one does once the report is in
    reportProvider: vi.fn(({ children }: IProviderProps) => children)
}));
vi.mock("../../src/components/report-editor-contents", () => ({ ReportEditorContents: reportEditorContents }));
vi.mock("../../src/components/report-provider", () => ({ ReportProvider: reportProvider }));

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

    it("puts the report it loaded in the provider, for the user in their role, editable unless the host says", async () => {
        const loaded: IInitialForm = { catalogItem: fakeCatalogItem(), form: fakeForm(), reason: "open", skippedSettings: [], Component: () => null };

        await mount({ load: async () => loaded });

        expect(reportProvider.mock.lastCall![0]).toMatchObject({ initialForm: loaded, mode: "editable", role: "author" });
    });

    it("hands its ref to the report it shows, where the host reaches save and the rest", async () => {
        const ref = createRef<IReportEditorComponent>();

        await mount({ ref });

        expect(reportEditorContents.mock.lastCall![0].ref).toBe(ref);
    });

    /** `useService` throws outside a provider, so the contents reach the services only if the report editor gave them. */
    it("gives what is inside its setup's services: its options, panels and modals, and a host's own options", async () => {
        let reached: IReportEditorService | undefined;
        reportEditorContents.mockImplementationOnce(() => {
            reached = useService<IReportEditorService>(IReportEditorService);
            return null;
        });

        const { setup } = await mount();

        expect(reached).toBe(setup.get<IReportEditorService>(IReportEditorService));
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
