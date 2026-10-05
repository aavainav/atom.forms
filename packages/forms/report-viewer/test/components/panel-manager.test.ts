import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ServicesContext } from "@common/react";
import { ControllerManager, FormMode, FormModel, FormType, ReportRole } from "@forms/core";
import { getReviewController, IReviewComment } from "@forms/review";
import { IViolationSelectorService, IViolationService, ViolationSelectorService } from "@forms/violations";
import { WorkflowService } from "@forms/workflow";
import { IServiceCollection } from "@shrub/core";

import PanelManager from "../../src/components/panel/manager";
import { ReportViewerModule } from "../../src/module";
import { IModalService } from "../../src/services/modal";
import { IPresetService, PresetService } from "../../src/services/preset";
import { IPresetSelectorService, PresetSelectorService } from "../../src/services/preset-selector";
import { IReportViewerDataManager, IReportViewerOptionRegistrationService, IReportViewerService, ReportViewerService } from "../../src/services/report-viewer";
import { IReviewService, ReviewService } from "../../src/services/review";
import { IValidationService, ValidationService } from "../../src/services/validation";
import { issue, IStubPage } from "../fixtures/validation-issues";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const record: IStubPage = { ids: ["record-1"], title: "Record Page" };
const comment: IReviewComment = { at: 1, author: { id: "reviewer-1", name: "Reviewer One" }, id: "c-1", isResolved: false, target: { level: "form" }, text: "Needs a narrative." };
const firstName = issue({ field: { id: "f1", label: "First Name", name: "first-name" }, message: "First Name is required", page: record, pageId: "record-1", section: "Person Section" });

interface IStubFormOptions {
    readonly mode?: FormMode;
    readonly type?: FormType;
    readonly violationListId?: string;
}

/** A form on the real form's prototype, so it is a form without a cast: the panels read its mode, its violation list, what extracting it gives, and where an issue is. */
function stubForm({ mode = "editable", type = "crash", violationListId }: IStubFormOptions = {}): FormModel<any> {
    return Object.assign(Object.create(FormModel.prototype), {
        history: [],
        id: "form-1",
        mode,
        name: "Stub Form",
        status: "draft",
        type,
        version: "1.0",
        violationListId,
        extractData: () => ({ name: "Stub Form", status: "draft", type, version: "1.0" }),
        getIsDirty: () => false,
        getPageIdForIssue: () => "record-1",
        getPagesFor: () => [{ id: "record-1" }],
        mapper: undefined
    });
}

const mounted: Array<() => void> = [];

interface IMountOptions extends IStubFormOptions {
    /** The review comments the form holds: one, unless said otherwise, so an author is offered review. */
    readonly comments?: ReadonlyArray<IReviewComment>;
    readonly dataManager?: Partial<IReportViewerDataManager<any>>;
    /** How the user stands to the report: an author unless said otherwise. */
    readonly role?: ReportRole;
}

/** The host every test gets unless it says otherwise: one with presets, and one that keeps comments. */
const host: Partial<IReportViewerDataManager<any>> = { read: async () => undefined, readPresets: async () => [], writeComments: async () => undefined };

/** Mounts the manager over a form and a host, against the real services the option buttons raise and the report viewer's own options. */
function mount({ comments = [comment], dataManager = host, role = "author", ...form }: IMountOptions = {}) {
    const controllers = new ControllerManager();
    controllers.setRole(role);
    controllers.loadForm(stubForm(form));
    getReviewController(controllers).load(comments);

    const presetSelector = new PresetSelectorService();
    const reviewService = new ReviewService();
    const validationService = new ValidationService();
    const violationSelector = new ViolationSelectorService();
    const readPresets = vi.fn(async () => []);
    const reportViewerService = new ReportViewerService({} as never, new WorkflowService());
    const registry = new Map<unknown, unknown>([
        [IModalService, { showConfirmModal: vi.fn(), showModal: vi.fn() }],
        [IPresetSelectorService, presetSelector],
        [IPresetService, new PresetService()],
        [IReportViewerOptionRegistrationService, reportViewerService],
        [IReportViewerService, reportViewerService],
        [IReviewService, reviewService],
        [IValidationService, validationService],
        [IViolationSelectorService, violationSelector],
        [IViolationService, { getBinding: () => undefined, getViolations: async () => [] }]
    ]);
    const services = { get: (service: unknown) => registry.get(service) } as IServiceCollection;
    // the options register before configure awaits the host, so they are in place without waiting on it
    void new ReportViewerModule().configure({ next: async () => { }, services } as never);
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    const manager = dataManager && { ...dataManager, readPresets: dataManager.readPresets && readPresets } as IReportViewerDataManager<any>;

    act(() => root.render(createElement(ServicesContext.Provider, { value: services }, createElement(PanelManager, { catalogItem: {} as never, controllers, dataManager: manager, onError: vi.fn() }))));
    mounted.push(() => { act(() => root.unmount()); container.remove(); });

    const panels = (): NodeListOf<HTMLElement> => container.querySelectorAll<HTMLElement>(".offcanvas");
    const panel = (): HTMLElement => panels()[0];
    /** The heading of the panel showing, or undefined while none is. */
    const showing = (): string | undefined => panel().classList.contains("show") ? panel().querySelector("h5")?.textContent ?? undefined : undefined;
    /** Lets a panel loaded lazily arrive, polling until its heading shows or the budget runs out. */
    const settle = async (heading?: string): Promise<void> => {
        const deadline = Date.now() + 3000;

        do {
            await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
        } while (heading && showing() !== heading && Date.now() < deadline);
    };

    return { container, panel, panels, presetSelector, readPresets, reviewService, settle, showing, validationService, violationSelector };
}

afterEach(() => {
    mounted.splice(0).forEach(unmount => unmount());
    document.body.innerHTML = "";
});

describe("PanelManager", () => {
    it("has one panel, on the right, closed until something asks for one", () => {
        const { panel, panels, showing } = mount();

        expect(panels()).toHaveLength(1);
        expect(panel().classList).toContain("offcanvas-end");
        expect(showing()).toBeUndefined();
    });

    it("opens the presets panel when its option asks", async () => {
        const { presetSelector, settle, showing } = mount();

        act(() => presetSelector.openSelector());
        await settle("Presets");

        expect(showing()).toBe("Presets");
    });

    it("opens the violations panel when its option asks, for a form with a violation list", async () => {
        const { settle, showing, violationSelector } = mount({ type: "citation", violationListId: "list" });

        act(() => violationSelector.openSelector());
        await settle("Violations");

        expect(showing()).toBe("Violations");
    });

    it("opens the validation panel when issues are found, and not for a clean validation", () => {
        const clean = mount();
        act(() => clean.validationService.showIssues([]));
        expect(clean.showing()).toBeUndefined();

        const { showing, validationService } = mount();
        act(() => validationService.showIssues([firstName]));
        expect(showing()).toBe("Validation");
    });

    it("toggles the review panel each time its option asks", () => {
        const { reviewService, showing } = mount();

        act(() => reviewService.togglePanel());
        expect(showing()).toBe("Review");

        act(() => reviewService.togglePanel());
        expect(showing()).toBeUndefined();
    });

    it("opens review for a reviewer before there is a comment, to make the first one", () => {
        const { reviewService, showing } = mount({ comments: [], role: "reviewer" });

        act(() => reviewService.togglePanel());

        expect(showing()).toBe("Review");
    });

    it("replaces the panel showing with the one asked for, so only one is ever open", async () => {
        const { panels, presetSelector, reviewService, settle, showing, validationService } = mount();

        act(() => reviewService.togglePanel());
        act(() => validationService.showIssues([firstName]));
        expect(showing()).toBe("Validation");

        act(() => presetSelector.openSelector());
        await settle("Presets");
        expect(showing()).toBe("Presets");
        expect(panels()).toHaveLength(1);
        expect(panels()[0].querySelectorAll("h5")).toHaveLength(1);
    });

    it("closes from the header of the panel showing", () => {
        const { panel, reviewService, showing } = mount();

        act(() => reviewService.togglePanel());
        act(() => panel().querySelector<HTMLElement>(".btn-close")!.click());

        expect(showing()).toBeUndefined();
    });

    /** Only the open panel's contents are mounted, so one closed or replaced starts afresh, reading its list again. */
    it("mounts a panel's contents afresh each time it opens", async () => {
        const { presetSelector, readPresets, reviewService, settle } = mount();

        act(() => presetSelector.openSelector());
        await settle("Presets");
        act(() => reviewService.togglePanel());
        act(() => presetSelector.openSelector());
        await settle("Presets");

        expect(readPresets).toHaveBeenCalledTimes(2);
    });

    describe("a panel the form does not offer", () => {
        it.each<[string, IMountOptions]>([
            ["presets, to a host that has none", { dataManager: { read: async () => undefined } }],
            ["presets, to a form that cannot be edited", { mode: "viewable" }],
            ["presets, to someone other than its author", { role: "reviewer" }]
        ])("opens nothing for %s", async (_, options) => {
            const { presetSelector, settle, showing } = mount(options);

            act(() => presetSelector.openSelector());
            await settle();

            expect(showing()).toBeUndefined();
        });

        it.each<[string, IMountOptions]>([
            ["a form with no violation list", { type: "citation" }],
            ["a form that is not a citation", { violationListId: "list" }]
        ])("opens nothing for violations, to %s", async (_, options) => {
            const { settle, showing, violationSelector } = mount(options);

            act(() => violationSelector.openSelector());
            await settle();

            expect(showing()).toBeUndefined();
        });

        it.each<[string, IMountOptions]>([
            ["where the form cannot be reviewed", { dataManager: { read: async () => undefined } }],
            ["to an author before there is a comment to read", { comments: [] }],
            ["to someone who only views the report", { role: "viewer" }],
            ["on a form that is not a crash report", { role: "reviewer", type: "citation" }]
        ])("opens nothing for review, %s", (_, options) => {
            const { reviewService, showing } = mount(options);

            act(() => reviewService.togglePanel());

            expect(showing()).toBeUndefined();
        });
    });
});
