import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, fake, fakeConfigurator, mount as mountElement, settle, waitFor } from "@common/testing";
import { ServicesContext } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { IRuleIssue, ControllerManager, ControllerManagerContext, FOffCanvas, FormMode, FormModel, FormType, PageModel, ReportRole } from "@forms/core";
import { AuditDescriptionService, IAuditDescriptionService } from "@forms/feature-audit";
import { IReviewComment, IReviewController } from "@forms/feature-review";
import { IViolationSelectorService, IViolationService, ViolationSelectorService, ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { IModalService, IPanelController, ModalService } from "@forms/workbench";
import { WorkflowService } from "@forms/workflow";

import PanelManager from "../../src/components/panel/manager";
import { ReportEditorModule } from "../../src/module";
import { AssistantService, IAssistantService } from "../../src/services/assistant";
import { IFeatureService, IReportEditorFeature, IReportEditorPanelProps, FeatureService, ReportEditorOptionRuleOverrides } from "../../src/services/feature";
import { IPresetService, PresetService } from "../../src/services/preset";
import { IPresetSelectorService, PresetSelectorService } from "../../src/services/preset-selector";
import { IReportEditorDataManager, IReportEditorService, ReportEditorService } from "../../src/services/report-editor";
import { IReviewService, ReviewService } from "../../src/services/review";
import { IValidationService, ValidationService } from "../../src/services/validation";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { dataManagerWith } from "../fixtures/data-manager";
import { issue, rulesFinding, IFakePage } from "../fixtures/validation-issues";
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
        getPagesFor: () => [fake<PageModel>(PageModel, { id: "record-1" })],
        // a fake holds no fields, so marking the issues on them leaves it as it is
        validate(this: FormModel<any>) {
            return this;
        }
    });
}

interface IMountOptions extends IFakeFormOptions {
    /** The review comments the form holds: one, unless said otherwise, so an author is offered review. */
    readonly comments?: ReadonlyArray<IReviewComment>;
    readonly dataManager?: Partial<IReportEditorDataManager<any>>;
    /** The host's own features, registered after the report editor's as setup registers them. */
    readonly features?: ReadonlyArray<IReportEditorFeature>;
    /** The host's changes to the report editor's own rules. */
    readonly optionRules?: ReportEditorOptionRuleOverrides;
    /** How the user stands to the report: an author unless said otherwise. */
    readonly role?: ReportRole;
}

/** The host every test gets unless it says otherwise: one with presets, and one that keeps comments. */
const host: Partial<IReportEditorDataManager<any>> = { read: async () => undefined, readPresets: async () => [], writeComments: async () => undefined };

/** A host's feature with a panel of its own, which closes from its header as the report editor's do. */
const notes: IReportEditorFeature = {
    id: "notes",
    panels: [{ id: "notes", Component: ({ onClose }: IReportEditorPanelProps) => createElement(FOffCanvas.Header, { onClose }, createElement("h5", null, "Notes")) }]
};

/** Mounts the manager over a form and a host, against the real services the option buttons raise and the report editor's own options. */
function mount({ comments = [comment], dataManager = host, features = [], optionRules, role = "author", ...form }: IMountOptions = {}) {
    const controllers = new ControllerManager();
    controllers.setRole(role);
    controllers.loadForm(panelForm(form));
    controllers.getController<IReviewController>(IReviewController).load(comments);

    const featureService = new FeatureService();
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
        registration.registerInstance(IFeatureService, featureService);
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
    features.forEach(feature => featureService.registerFeature(feature));
    const manager = dataManager && dataManagerWith({ ...dataManager, readPresets: dataManager.readPresets && readPresets });

    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(PanelManager, { catalogItem: fakeCatalogItem(), dataManager: manager, onError: vi.fn(), optionRules }))));

    /** The heading of the panel drawn, or undefined while none is. */
    const showing = (): string | undefined => container.querySelector("h5")?.textContent ?? undefined;
    /** Waits for the panel with this heading to show, its contents being loaded lazily. */
    const opened = (heading: string): Promise<void> => waitFor(() => showing() === heading, `The ${heading} panel never showed.`, 3000);
    /** The panel the controller holds open, whether or not its contents have arrived. */
    const open = () => controllers.getController<IPanelController>(IPanelController).open;
    /** Validates the report as the Validate button does, its rules finding the issues given. */
    const validate = (issues: ReadonlyArray<IRuleIssue>): void => {
        controllers.getRulesController(rulesFinding(issues));
        validationService.validate(controllers);
    };

    return { container, controllers, open, opened, presetSelector, readPresets, reviewService, showing, validate, violationSelector };
}

describe("PanelManager", () => {
    /** The side panel itself is the workbench's; this holds only what goes in it. */
    it("draws nothing until a panel is asked for", () => {
        expect(mount().container.childElementCount).toBe(0);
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

    it("leaves the full history out of the details where the host turns History off", async () => {
        const { container, controllers, opened } = mount({ optionRules: { audit: { enabled: false } } });

        act(() => controllers.getController<IPanelController>(IPanelController).show("details"));
        await opened("Report details");

        expect(container.querySelector("#details-full-history")).toBeNull();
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

    it("opens the validation panel on the report's check when it finds issues, and not for a clean one", () => {
        const clean = mount();
        act(() => clean.validate([]));
        expect(clean.showing()).toBeUndefined();

        const { container, showing, validate } = mount();
        act(() => validate([firstName]));
        expect(showing()).toBe("Validation");
        expect(container.querySelector("#validation-summary")!.textContent).toBe("1 error");
    });

    /** New Form leaves every panel open for the next report, which has not been checked. */
    it("keeps the validation panel open for the next report, saying it has not been checked", () => {
        const { container, controllers, showing, validate } = mount();
        act(() => validate([firstName]));

        act(() => controllers.reset());

        expect(showing()).toBe("Validation");
        expect(container.textContent).toContain("This report hasn't been checked yet.");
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

    it("opens review on a reviewable form, whether or not the host keeps comments", () => {
        const { reviewService, showing } = mount({ dataManager: { read: async () => undefined }, mode: "reviewable", role: "reviewer" });

        act(() => reviewService.togglePanel());

        expect(showing()).toBe("Review");
    });

    it("replaces the panel showing with the one asked for, so only one is ever open", async () => {
        const { container, opened, presetSelector, reviewService, showing, validate } = mount();

        act(() => reviewService.togglePanel());
        act(() => validate([firstName]));
        expect(showing()).toBe("Validation");

        act(() => presetSelector.openSelector());
        await opened("Presets");
        expect(showing()).toBe("Presets");
        expect(container.querySelectorAll("h5")).toHaveLength(1);
    });

    it("closes from the header of the panel showing", () => {
        const { container, reviewService, showing } = mount();

        act(() => reviewService.togglePanel());
        act(() => container.querySelector<HTMLElement>(".btn-close")!.click());

        expect(showing()).toBeUndefined();
    });

    it("draws a host feature's panel as it draws its own, closing it from its header", () => {
        const { container, controllers, showing } = mount({ features: [notes] });

        act(() => controllers.getController<IPanelController>(IPanelController).show("notes"));
        expect(showing()).toBe("Notes");

        act(() => container.querySelector<HTMLElement>(".btn-close")!.click());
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
            ["on a form that is not a crash report", { role: "reviewer", type: "citation" }],
            ["on a viewable form, though the host keeps comments", { mode: "viewable", role: "reviewer" }]
        ])("opens nothing for review, %s", (_, options) => {
            const { reviewService, showing } = mount(options);

            act(() => reviewService.togglePanel());

            expect(showing()).toBeUndefined();
        });
    });
});
