import { describe, expect, it, vi } from "vitest";
import { createServices, fake, fakeConfigurator } from "@common/testing";
import { FormCatalogService } from "@forms/catalog";
import { IDictationController, IPrefillCandidate, ISpeechRecognizer, ControllerManager, FormMapper, FormMode, FormModel, FormStatus, FormType, ReportRole } from "@forms/core";
import { AuditDescriptionService, IAuditDescriptionService, IAuditRecordBase } from "@forms/feature-audit";
import { IReviewComment, IReviewController } from "@forms/feature-review";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { WorkflowService } from "@forms/workflow";

import { ReportEditorModule } from "../src/module";
import { IFeatureService, IReportEditorFeature, FeatureService, ReportEditorOptionRuleOverrides } from "../src/services/feature";
import { IReportEditorDataManager, IReportEditorService, ReportEditorService } from "../src/services/report-editor";
import { fakeCrashForm, fakeForm } from "./fixtures/fake-form";
import { fakeRecognizer } from "./fixtures/fake-recognizer";

const comment: IReviewComment = { at: 1, author: { id: "reviewer-1", name: "Reviewer One" }, id: "c-1", isResolved: false, source: "reviewer", target: { level: "form" }, text: "Needs a narrative." };

/** A host that keeps comments and has presets. */
const host: IReportEditorDataManager<any> = { read: async () => undefined, readPresets: async () => [], writeComments: async () => undefined };

interface IShownOptions {
    /** What the host registered to hear the officer with, if anything. */
    readonly recognizer?: ISpeechRecognizer;
    readonly comments?: ReadonlyArray<IReviewComment>;
    /** How the form is viewed: editable unless said otherwise. */
    readonly mode?: FormMode;
    readonly optionRules?: ReportEditorOptionRuleOverrides;
    readonly role?: ReportRole;
    readonly status?: FormStatus;
    readonly type?: FormType;
}

/** The ids of the report editor's own options shown to the given role, over an editable form with a violation list and a mapper. */
function shown({ comments = [], mode = "editable", optionRules, recognizer, role = "author", status = "draft", type = "crash" }: IShownOptions = {}): Array<string> {
    const featureService = new FeatureService();
    const service = new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService());
    const services = createServices(registration => {
        registration.registerInstance(IAuditDescriptionService, new AuditDescriptionService());
        registration.registerInstance(IFeatureService, featureService);
        registration.registerInstance(IReportEditorService, service);
    });
    // the options register before configure awaits the host, so they are in place without waiting on it
    void new ReportEditorModule().configure(fakeConfigurator({ services }));

    const controllers = new ControllerManager();
    controllers.setRole(role);
    controllers.loadForm(fakeForm({ mapper: fake<FormMapper<FormModel<any>, object>>(FormMapper, { extract: () => ({}) }), mode, name: "Fake", status, type, violationListId: "list" }));
    controllers.getController<IReviewController>(IReviewController).load(comments);
    controllers.getController<IDictationController>(IDictationController).setRecognizer(recognizer);

    return featureService.getOptions(featureService.getOptionContext(controllers, host), optionRules).map(option => option.id);
}

/** The features the report editor's module registers, in the order it registers them. */
function registeredFeatures(): Array<IReportEditorFeature> {
    const featureService = new FeatureService();
    const service = new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService());
    const registerFeature = vi.spyOn(featureService, "registerFeature");
    const services = createServices(registration => {
        registration.registerInstance(IAuditDescriptionService, new AuditDescriptionService());
        registration.registerInstance(IFeatureService, featureService);
        registration.registerInstance(IReportEditorService, service);
    });
    void new ReportEditorModule().configure(fakeConfigurator({ services }));

    return registerFeature.mock.calls.map(([feature]) => feature);
}

describe("the report editor's own options", () => {
    it("registers each built-in as a feature holding its options", () => {
        expect(Object.fromEntries(registeredFeatures().map(feature => [feature.id, feature.options?.map(option => option.id)]))).toEqual({
            audit: ["audit"],
            "create-report": ["create-report"],
            "day-night-mode": ["day-night-mode"],
            details: ["details"],
            dictation: ["dictation"],
            layout: ["layout"],
            "new-form": ["new-form"],
            presets: ["presets"],
            printing: ["print"],
            "report-data": ["report-data"],
            review: ["review"],
            validation: ["validate"],
            violations: ["violations"]
        });
    });

    it("files each option under its toolbar group, a report for a person right after a new report", () => {
        const registered = registeredFeatures().flatMap(feature => feature.options ?? []);

        expect(Object.fromEntries(registered.map(option => [option.id, option.group]))).toEqual({
            audit: "report",
            "create-report": "report",
            "day-night-mode": "display",
            details: "report",
            dictation: "entry",
            layout: "display",
            "new-form": "report",
            presets: "entry",
            print: "report",
            "report-data": "report",
            review: "checks",
            validate: "checks",
            violations: "entry"
        });

        // the toolbar keeps a group in the order its options were registered
        const ids = registered.map(option => option.id);
        expect(ids.indexOf("create-report")).toBe(ids.indexOf("new-form") + 1);
    });

    it("offers an author the draft's tools and a new form, leaving review until there is a comment", () => {
        expect(shown()).toEqual(["validate", "presets", "new-form", "details", "audit", "print", "day-night-mode"]);
        expect(shown({ comments: [comment] })).toEqual(["validate", "review", "presets", "new-form", "details", "audit", "print", "day-night-mode"]);
    });

    it("offers a reviewer review before there is a comment, but not presets or a new form", () => {
        expect(shown({ role: "reviewer" })).toEqual(["validate", "review", "details", "audit", "print", "day-night-mode"]);
    });

    it("offers a viewer validation, the details, printing and the theme only", () => {
        expect(shown({ comments: [comment], role: "viewer" })).toEqual(["validate", "details", "audit", "print", "day-night-mode"]);
    });

    it("offers violations on a citation and review only on a crash report", () => {
        expect(shown({ role: "reviewer", type: "citation" })).toEqual(["validate", "violations", "details", "audit", "print", "layout", "day-night-mode"]);
    });

    it("offers only what does not change the report once it is past draft", () => {
        expect(shown({ status: "issued", type: "citation" })).toEqual(["new-form", "details", "audit", "print", "layout", "day-night-mode"]);
    });

    it("offers dictation on a draft only where the host gave something to hear the officer with", () => {
        const recognizer = fakeRecognizer().recognizer;

        expect(shown({ recognizer })).toEqual(["validate", "presets", "dictation", "new-form", "details", "audit", "print", "day-night-mode"]);
        expect(shown({ recognizer, status: "issued", type: "citation" })).not.toContain("dictation");
        expect(shown()).not.toContain("dictation");
    });

    /** Crash reports have no wizard yet. */
    it("offers the layout switch on citations and warnings only", () => {
        expect(shown({ type: "citation" })).toContain("layout");
        expect(shown({ type: "warning" })).toContain("layout");
        expect(shown()).not.toContain("layout");
    });

    /** A reviewer reads the whole report, so review is always on paper. */
    it("offers the layout switch except while the report is being reviewed", () => {
        expect(shown({ mode: "viewable", role: "viewer", type: "citation" })).toContain("layout");
        expect(shown({ mode: "reviewable", role: "reviewer", status: "inReview", type: "citation" })).not.toContain("layout");
    });

    it("offers the report data only once a host turns it on", () => {
        expect(shown({ optionRules: { "report-data": { enabled: true } } })).toContain("report-data");
    });
});

describe("the report editor's own panels", () => {
    it("registers each panel with the feature it belongs to", () => {
        const withPanels = registeredFeatures().filter(feature => feature.panels);

        expect(Object.fromEntries(withPanels.map(feature => [feature.id, feature.panels?.map(panel => panel.id)]))).toEqual({
            audit: ["audit"],
            "create-report": ["create-report"],
            details: ["details"],
            dictation: ["dictation"],
            presets: ["presets"],
            review: ["review"],
            validation: ["validation"],
            violations: ["violations"]
        });
    });
});

describe("create report", () => {
    const candidate: IPrefillCandidate = { formPageId: "page-1", pageId: "person-a", title: "Person 1: DANA WHITFIELD" };
    const keeps: Pick<IReportEditorDataManager<any>, "childForms" | "createReport"> = { childForms: [{ identity: { name: "Demo Citation", version: "1.0" } }], createReport: async () => undefined };

    /** Whether "Start a report for a person" is offered over the form, to the role, by a host with what is given of a form to write on and a way to keep it. */
    function isOffered(form: FormModel<any>, role: ReportRole = "author", host: Partial<IReportEditorDataManager<any>> = keeps): boolean {
        const featureService = new FeatureService();
        const service = new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService());
        const services = createServices(registration => {
            registration.registerInstance(IAuditDescriptionService, new AuditDescriptionService());
            registration.registerInstance(IFeatureService, featureService);
            registration.registerInstance(IReportEditorService, service);
        });
        void new ReportEditorModule().configure(fakeConfigurator({ services }));

        const controllers = new ControllerManager();
        controllers.setRole(role);
        controllers.loadForm(form);
        const dataManager: IReportEditorDataManager<any> = { read: async () => undefined, ...host };

        return featureService.isOptionShown("create-report", featureService.getOptionContext(controllers, dataManager));
    }

    it("is offered on a crash report with someone to write it for, by a host with a form to write it on that can keep it", () => {
        expect(isOffered(fakeCrashForm({ getPrefillCandidates: () => [candidate] }))).toBe(true);
    });

    /** The new report is one of its own, so the crash's status does not hold it back. */
    it("is offered whatever the crash report's status", () => {
        expect(isOffered(fakeCrashForm({ getPrefillCandidates: () => [candidate], status: "inReview" }))).toBe(true);
    });

    it("is not offered by a host that cannot keep the report, or offers no form to write it on", () => {
        expect(isOffered(fakeCrashForm({ getPrefillCandidates: () => [candidate] }), "author", { childForms: keeps.childForms })).toBe(false);
        expect(isOffered(fakeCrashForm({ getPrefillCandidates: () => [candidate] }), "author", { createReport: keeps.createReport })).toBe(false);
        expect(isOffered(fakeCrashForm({ getPrefillCandidates: () => [candidate] }), "author", { ...keeps, childForms: [] })).toBe(false);
    });

    it("is not offered on a crash form that names no one to cite", () => {
        expect(isOffered(fakeCrashForm())).toBe(false);
    });

    it("is not offered on a report that is not a crash report, or to a reviewer", () => {
        expect(isOffered(fakeForm({ type: "citation" }))).toBe(false);
        expect(isOffered(fakeCrashForm({ getPrefillCandidates: () => [candidate] }), "reviewer")).toBe(false);
    });
});

describe("the descriptions the report editor adds", () => {
    it("describes the kinds the packages beneath it add, which the audit cannot see", () => {
        const descriptions = new AuditDescriptionService();
        const service = new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService());
        const services = createServices(registration => {
            registration.registerInstance(IAuditDescriptionService, descriptions);
            registration.registerInstance(IFeatureService, new FeatureService());
            registration.registerInstance(IReportEditorService, service);
        });
        void new ReportEditorModule().configure(fakeConfigurator({ services }));
        const base: IAuditRecordBase = { at: 1, form: { id: "form-1", name: "Fake", revision: 0, version: "1.0" }, id: "record-1", isDiagnostic: false, role: "author" };

        expect(descriptions.describe({ ...base, kind: "comment-added", commentId: "c-1", target: "Plate Number" })).toEqual({ category: "review", title: "Commented", detail: "Plate Number" });
        expect(descriptions.describe({ ...base, kind: "comment-resolved", commentId: "c-1", target: "Plate Number" })?.title).toBe("Resolved a comment");
        expect(descriptions.describe({ ...base, kind: "comment-reopened", commentId: "c-1", target: "Plate Number" })?.title).toBe("Reopened a comment");
        expect(descriptions.describe({ ...base, kind: "cross-check-run", suggestionCount: 1 })).toEqual({ category: "review", title: "The assistant read the report", detail: "1 suggestion" });
        expect(descriptions.describe({ ...base, kind: "cross-check-run", suggestionCount: 3 })?.detail).toBe("3 suggestions");
        expect(descriptions.describe({ ...base, kind: "preset-applied", fields: ["courtName"], preset: "speeding" })).toEqual({ category: "changes", title: "Applied preset speeding", fields: ["courtName"] });
        expect(descriptions.describe({ ...base, kind: "session-restored", fields: ["plate"], takenAt: 1 })?.title).toBe("Restored unsaved work");
        expect(descriptions.describe({ ...base, kind: "violations-added", codes: ["56-5-1520", "56-5-2920"], fields: [] })).toMatchObject({ title: "Added 2 violations", detail: "56-5-1520, 56-5-2920" });
    });
});
