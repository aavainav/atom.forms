import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, fake, fakeConfigurator, mount as mountElement, settle, waitFor } from "@common/testing";
import { ServicesContext } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { ControllerManager, ControllerManagerContext, FormMode, FormModel, FormType, PageModel, ReportRole } from "@forms/core";
import { AuditDescriptionService, IAuditDescriptionService } from "@forms/feature-audit";
import { IReviewComment, IReviewController } from "@forms/feature-review";
import { IViolationSelectorService, IViolationService, ViolationSelectorService, ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { WorkflowService } from "@forms/workflow";

import PanelManager from "../../src/components/panel/manager";
import { IPanelController } from "../../src/controllers/panel-controller";
import { ReportEditorModule } from "../../src/module";
import { AssistantService, IAssistantService } from "../../src/services/assistant";
import { IFeatureService, FeatureService } from "../../src/services/feature";
import { IModalService, ModalService } from "../../src/services/modal";
import { IPresetService, PresetService } from "../../src/services/preset";
import { IPresetSelectorService, PresetSelectorService } from "../../src/services/preset-selector";
import { IReportEditorDataManager, IReportEditorService, ReportEditorService } from "../../src/services/report-editor";
import { IReviewService, ReviewService } from "../../src/services/review";
import { IValidationService, ValidationService } from "../../src/services/validation";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { dataManagerWith } from "../fixtures/data-manager";
import { issue, IFakePage } from "../fixtures/validation-issues";
import { fakeForm } from "../fixtures/fake-form";

const record: IFakePage = { ids: ["record-1"], title: "Record Page" };
const comment: IReviewComment = { at: 1, author: { id: "reviewer-1", name: "Reviewer One" }, id: "c-1", isResolved: false, source: "reviewer", target: { level: "form" }, text: "Needs a narrative." };
const firstName = issue({ field: { id: "f1", label: "First Name", name: "first-name" }, message: "First Name is required", page: record, pageId: "record-1", section: "Person Section" });

interface IFakeFormOptions {
    readonly mode?: FormMode;
    readonly type?: FormType;
    readonly violationListId?: string;
}

/** The form the panels read: its mode, its violation list, what extracting it gives, and where an issue is. */
function panelForm({ mode = "editable", type = "crash", violationListId }: IFakeFormOptions = {}): FormModel<any> {
    return fakeForm({
        mode,
        type,
        violationListId,
        extractData: () => ({ name: "Fake Form", status: "draft", type, version: "1.0" }),
        getPageIdForIssue: () => "record-1",
        getPagesFor: () => [fake<PageModel>(PageModel, { id: "record-1" })]
    });
}

interface IMountOptions extends IFakeFormOptions {
    /** The review comments the form holds: one, unless said otherwise, so an author is offered review. */
    readonly comments?: ReadonlyArray<IReviewComment>;
    readonly dataManager?: Partial<IReportEditorDataManager<any>>;
    /** How the user stands to the report: an author unless said otherwise. */
    readonly role?: ReportRole;
}

/** The host every test gets unless it says otherwise: one with presets, and one that keeps comments. */
const host: Partial<IReportEditorDataManager<any>> = { read: async () => undefined, readPresets: async () => [], writeComments: async () => undefined };

/** Mounts the manager over a form and a host, against the real services the option buttons raise and the report editor's own options. */
function mount({ comments = [comment], dataManager = host, role = "author", ...form }: IMountOptions = {}) {
    const controllers = new ControllerManager();
    controllers.setRole(role);
    controllers.loadForm(panelForm(form));
    controllers.getController<IReviewController>(IReviewController).load(comments);

    const presetSelector = new PresetSelectorService();
    const reviewService = new ReviewService();
    const validationService = new ValidationService();
    const violationSelector = new ViolationSelectorService();
    const violationService = new ViolationService();
    const readPresets = vi.fn(async () => []);
    const reportEditorService = new ReportEditorService(new FormCatalogService(), new ValueListService(), violationService, new WorkflowService());
    const services = createServices(registration => {
        registration.registerInstance(IAssistantService, new AssistantService(validationService));
        registration.registerInstance(IAuditDescriptionService, new AuditDescriptionService());
        registration.registerInstance(IFeatureService, new FeatureService());
        registration.registerInstance(IModalService, new ModalService());
        registration.registerInstance(IPresetSelectorService, presetSelector);
        registration.registerInstance(IPresetService, new PresetService());
        registration.registerInstance(IReportEditorService, reportEditorService);
        registration.registerInstance(IReviewService, reviewService);
        registration.registerInstance(IValidationService, validationService);
        registration.registerInstance(IViolationSelectorService, violationSelector);
        registration.registerInstance(IViolationService, violationService);
    });
    // the options register before configure awaits the host, so they are in place without waiting on it
    void new ReportEditorModule().configure(fakeConfigurator({ services }));
    const manager = dataManager && dataManagerWith({ ...dataManager, readPresets: dataManager.readPresets && readPresets });

    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(PanelManager, { catalogItem: fakeCatalogItem(), dataManager: manager, onError: vi.fn() }))));

    const panels = (): NodeListOf<HTMLElement> => container.querySelectorAll<HTMLElement>(".offcanvas");
    const panel = (): HTMLElement => panels()[0];
    /** The heading of the panel showing, or undefined while none is. */
    const showing = (): string | undefined => panel().classList.contains("show") ? panel().querySelector("h5")?.textContent ?? undefined : undefined;
    /** Waits for the panel with this heading to show, its contents being loaded lazily. */
    const opened = (heading: string): Promise<void> => waitFor(() => showing() === heading, `The ${heading} panel never showed.`, 3000);
    /** The panel the controller holds open, whether or not its contents have arrived. */
    const open = () => controllers.getController<IPanelController>(IPanelController).open;

    return { container, controllers, open, opened, panel, panels, presetSelector, readPresets, reviewService, showing, validationService, violationSelector };
}

describe("PanelManager", () => {
    it("has one panel, on the right, closed until something asks for one", () => {
        const { panel, panels, showing } = mount();

        expect(panels()).toHaveLength(1);
        expect(panel().classList).toContain("offcanvas-end");
        expect(showing()).toBeUndefined();
    });

    it("shows the report's details when their panel is opened", async () => {
        const { controllers, opened, showing } = mount();

        act(() => controllers.getController<IPanelController>(IPanelController).show("details"));
        await opened("Report details");

        expect(showing()).toBe("Report details");
    });

    it("shows dictation's help when its panel is opened", async () => {
        const { controllers, opened, showing } = mount();

        act(() => controllers.getController<IPanelController>(IPanelController).show("dictation"));
        await opened("Dictation");

        expect(showing()).toBe("Dictation");
    });

    it("shows the report's history when its panel is opened", async () => {
        const { controllers, opened, showing } = mount();

        act(() => controllers.getController<IPanelController>(IPanelController).show("audit"));
        await opened("History");

        expect(showing()).toBe("History");
    });

    it("goes from the details to the full history", async () => {
        const { container, controllers, opened, showing } = mount();

        act(() => controllers.getController<IPanelController>(IPanelController).show("details"));
        await opened("Report details");
        act(() => container.querySelector<HTMLButtonElement>("#details-full-history")!.click());
        await opened("History");

        expect(showing()).toBe("History");
    });

    it("opens the presets panel when its option asks", async () => {
        const { opened, presetSelector, showing } = mount();

        act(() => presetSelector.openSelector());
        await opened("Presets");

        expect(showing()).toBe("Presets");
    });

    it("opens the violations panel when its option asks, for a form with a violation list", async () => {
        const { opened, showing, violationSelector } = mount({ type: "citation", violationListId: "list" });

        act(() => violationSelector.openSelector());
        await opened("Violations");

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
        const { opened, panels, presetSelector, reviewService, showing, validationService } = mount();

        act(() => reviewService.togglePanel());
        act(() => validationService.showIssues([firstName]));
        expect(showing()).toBe("Validation");

        act(() => presetSelector.openSelector());
        await opened("Presets");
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
        const { opened, presetSelector, readPresets, reviewService } = mount();

        act(() => presetSelector.openSelector());
        await opened("Presets");
        act(() => reviewService.togglePanel());
        act(() => presetSelector.openSelector());
        await opened("Presets");

        expect(readPresets).toHaveBeenCalledTimes(2);
    });

    describe("a panel the form does not offer", () => {
        it.each<[string, IMountOptions]>([
            ["presets, to a host that has none", { dataManager: { read: async () => undefined } }],
            ["presets, to a form that cannot be edited", { mode: "viewable" }],
            ["presets, to someone other than its author", { role: "reviewer" }]
        ])("opens nothing for %s", async (_, options) => {
            const { open, presetSelector, showing } = mount(options);

            act(() => presetSelector.openSelector());
            await settle();

            expect(open()).toBeUndefined();
            expect(showing()).toBeUndefined();
        });

        it.each<[string, IMountOptions]>([
            ["a form with no violation list", { type: "citation" }],
            ["a form that is not a citation", { violationListId: "list" }]
        ])("opens nothing for violations, to %s", async (_, options) => {
            const { open, showing, violationSelector } = mount(options);

            act(() => violationSelector.openSelector());
            await settle();

            expect(open()).toBeUndefined();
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
