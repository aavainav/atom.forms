import { act, createElement, createRef, ReactNode, Ref } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { useService } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { IActor, FormMode, ReportRole } from "@forms/core";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { INotificationService, NotificationService } from "@forms/workbench";
import { WorkflowService } from "@forms/workflow";

import { PanelManager } from "../../src/components/panel";
import { IReportEditorSettings, ReportEditor } from "../../src/components/report-editor";
import { IReportEditorComponent } from "../../src/components/report-editor-contents";
import { ReportEditorOptions } from "../../src/components/report-editor-options";
import { ReportIdentity, ReportState } from "../../src/components/status-bar";
import { WorkflowActions } from "../../src/components/workflow";
import { ReportEditorOptionRuleOverrides } from "../../src/services/feature";
import { IHostWarningService, HostWarningService } from "../../src/services/host-warning";
import { IInitialForm, IReportEditorDataManager, IReportEditorService, ReportEditorService } from "../../src/services/report-editor";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { dataManagerWith } from "../fixtures/data-manager";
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

/** What the test reads off the props the workbench is handed. */
interface IWorkbenchProps {
    /** What it holds at the toolbar's end. */
    readonly actions?: ReactNode;
    /** What it draws beneath the toolbar. */
    readonly children?: ReactNode;
    /** What its side panel holds. */
    readonly panel?: ReactNode;
    /** What it holds at the status bar's end. */
    readonly statusEnd?: ReactNode;
    /** What it holds at the status bar's start. */
    readonly statusStart?: ReactNode;
    /** What it holds at the toolbar's start. */
    readonly toolbar?: ReactNode;
}

/** What a test mounts the report editor with. */
interface IMountOptions {
    /** The host's data manager; one naming every store as null unless given. */
    readonly dataManager?: IReportEditorDataManager<any>;
    readonly load?: () => Promise<IInitialForm>;
    readonly ref?: Ref<IReportEditorComponent>;
    /** How the host renders the report. */
    readonly settings?: IReportEditorSettings;
    readonly template?: string;
}

// what the provider, the workbench and the contents do once loaded is their own business, and is tested there; only what they're handed is read here
const { reportEditorContents, reportProvider, workbench } = vi.hoisted(() => ({
    reportEditorContents: vi.fn((_props: IContentsProps) => null),
    // draws what it holds, as the real one does once the report is in
    reportProvider: vi.fn(({ children }: IProviderProps) => children),
    // draws the report it frames and leaves out its toolbar, side panel and status bar, whose parts read controllers no provider made here
    workbench: vi.fn(({ children }: IWorkbenchProps) => children)
}));
vi.mock("../../src/components/report-editor-contents", () => ({ ReportEditorContents: reportEditorContents }));
vi.mock("../../src/components/report-provider", () => ({ ReportProvider: reportProvider }));
vi.mock("@forms/workbench", async importOriginal => ({ ...await importOriginal<typeof import("@forms/workbench")>(), Workbench: workbench }));

const identity = { name: "Fake Form", version: "1.0" };
const dataManager = dataManagerWith({});

/** Mounts the report editor over the real service, its load answering a fake form or as it is told, and gives back what it was asked to load. */
async function mount({ dataManager: manager = dataManager, load = async () => ({ catalogItem: fakeCatalogItem(), form: fakeForm(), reason: "open", skippedSettings: [], Component: () => null }), ref, settings, template }: IMountOptions = {}) {
    const reportEditorService = new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService());
    const loadForm = vi.spyOn(reportEditorService, "loadForm").mockImplementation(load);
    const setup = fakeSetup(createServices(registration => {
        registration.registerInstance(IHostWarningService, new HostWarningService());
        registration.registerInstance(INotificationService, new NotificationService());
        registration.registerInstance(IReportEditorService, reportEditorService);
    }));

    const { container } = mountElement(createElement(ReportEditor, { dataManager: manager, identity, ref, role: "author", settings, setup, template }));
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

    it("tells the host's developer of a store its data manager leaves out, as the report loads", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

        // left out, as only plain JavaScript can, rather than given as null
        await mount({ dataManager: Object.assign(dataManagerWith({}), { numbers: undefined }) });

        expect(warn).toHaveBeenCalledOnce();
        expect(warn.mock.calls[0][0]).toContain("leaves out \"numbers\"");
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

    it("fills the side panel with the report's panels, for the form it loaded and the host's rules", async () => {
        const loaded: IInitialForm = { catalogItem: fakeCatalogItem(), form: fakeForm(), reason: "open", skippedSettings: [], Component: () => null };
        const optionRules: ReportEditorOptionRuleOverrides = { presets: { roles: ["author", "reviewer"] } };

        await mount({ load: async () => loaded, settings: { optionRules } });

        expect(workbench.mock.lastCall![0].panel).toMatchObject({ type: PanelManager, props: { catalogItem: loaded.catalogItem, dataManager, optionRules } });
    });

    describe("the toolbar", () => {
        const rivera: IActor = { id: "4471", name: "Sgt. Rivera" };
        const optionRules: ReportEditorOptionRuleOverrides = { "report-data": { enabled: true } };

        it("starts with the options when the host shows them, handing them its rules and the user", async () => {
            await mount({ settings: { optionRules, showOptions: true, user: rivera } });

            expect(workbench.mock.lastCall![0].toolbar).toMatchObject({ type: ReportEditorOptions, props: { dataManager, optionRules, user: rivera } });
        });

        it("leaves the options out unless the host shows them", async () => {
            await mount({ settings: { user: rivera } });

            expect(workbench.mock.lastCall![0].toolbar).toBeFalsy();
        });

        it("ends with Save and the workflow's buttons for the user, shown with or without the options", async () => {
            await mount({ settings: { user: rivera } });

            expect(workbench.mock.lastCall![0].actions).toMatchObject({ type: WorkflowActions, props: { dataManager, user: rivera } });
        });
    });

    describe("the status bar", () => {
        it("starts with what the report is and ends with how it stands, by the host's rules", async () => {
            const optionRules: ReportEditorOptionRuleOverrides = { details: { enabled: false } };

            await mount({ settings: { optionRules } });

            expect(workbench.mock.lastCall![0].statusStart).toMatchObject({ type: ReportIdentity });
            expect(workbench.mock.lastCall![0].statusEnd).toMatchObject({ type: ReportState, props: { dataManager, optionRules, tooltipPlacement: "top" } });
        });

        it("is left out when the host turns it off", async () => {
            await mount({ settings: { showStatusBar: false } });

            expect(workbench.mock.lastCall![0].statusStart).toBeFalsy();
            expect(workbench.mock.lastCall![0].statusEnd).toBeFalsy();
        });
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
