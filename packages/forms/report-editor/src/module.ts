import { lazy } from "react";
import { IDictationController } from "@forms/core";
import { FormCatalogModule } from "@forms/catalog";
import { IAuditDescriptionService, AuditContents, AuditModule } from "@forms/feature-audit";
import { PrintingModule } from "@forms/feature-printing";
import { IReviewController } from "@forms/feature-review";
import { ViolationsModule } from "@forms/feature-violations";
import { ValueListsModule } from "@forms/value-lists";
import { WorkbenchModule } from "@forms/workbench";
import { WorkflowModule } from "@forms/workflow";
import { IModule, IModuleConfigurator, IServiceRegistration } from "@shrub/core";

import { DictationContents } from "./components/dictation";
import { CreateReportContents, DetailsContents } from "./components/panel";
import { ReviewPanel } from "./components/review";
import { ValidationContents } from "./components/validation";
import {
    IAssistantService,
    IDictationService,
    IExternalEditorService,
    IFeatureService,
    IPresetSelectorService,
    IPresetService,
    IReportEditorService,
    IReviewService,
    IThemeService,
    IValidationService,
    AssistantService,
    DictationService,
    ExternalEditorService,
    FeatureService,
    PresetSelectorService,
    PresetService,
    ReportEditorService,
    ReviewService,
    ThemeService,
    ValidationService
} from "./services";

/** The report editor module: the top of the stack, depending on every package whose capability it offers. */
export class ReportEditorModule implements IModule {
    readonly name = "report-editor";
    readonly dependencies = [AuditModule, FormCatalogModule, ValueListsModule, ViolationsModule, PrintingModule, WorkflowModule, WorkbenchModule];

    configureServices(registration: IServiceRegistration): void {
        registration.register<IAssistantService, AssistantService>(IAssistantService, AssistantService);
        registration.register<IDictationService, DictationService>(IDictationService, DictationService);
        registration.register<IExternalEditorService, ExternalEditorService>(IExternalEditorService, ExternalEditorService);
        registration.register<IFeatureService, FeatureService>(IFeatureService, FeatureService);
        registration.register<IPresetSelectorService, PresetSelectorService>(IPresetSelectorService, PresetSelectorService);
        registration.register<IPresetService, PresetService>(IPresetService, PresetService);
        registration.register<IReportEditorService, ReportEditorService>(IReportEditorService, ReportEditorService);
        registration.register<IReviewService, ReviewService>(IReviewService, ReviewService);
        registration.register<IThemeService, ThemeService>(IThemeService, ThemeService);
        registration.register<IValidationService, ValidationService>(IValidationService, ValidationService);
    }

    async configure({ services, next }: IModuleConfigurator): Promise<void> {
        // the built-ins go through the same seam a host's features do, each option lazy so its chunk loads only when offered; the violations and presets panels load the first time they open
        const features = services.get<IFeatureService>(IFeatureService);
        const reportEditorService = services.get<IReportEditorService>(IReportEditorService);

        features.registerFeature({
            id: "validation",
            options: [{
                id: "validate",
                title: "Validate",
                group: "checks",
                Component: lazy(() => import("./components/options").then(module => ({ default: module.ValidateOption }))),
                rules: { statuses: ["draft"] }
            }],
            // no option shares its id, so it is always offered; a check that finds issues opens it
            panels: [{ id: "validation", Component: ValidationContents }]
        });

        features.registerFeature({
            id: "review",
            options: [{
                id: "review",
                title: "Review comments",
                group: "checks",
                Component: lazy(() => import("./components/options").then(module => ({ default: module.ReviewOption }))),
                rules: { formTypes: ["crash"], roles: ["author", "reviewer"] },
                dependencies: [IReviewController],
                // a reviewer is offered it wherever review can be done, to make the first comment; an author only once there is one to read
                canShow: ({ controllers, dataManager, form, role }) => reportEditorService.canReview(form, dataManager)
                    && (role === "reviewer" || controllers.getController<IReviewController>(IReviewController).comments.length > 0)
            }],
            panels: [{ id: "review", Component: ReviewPanel }]
        });

        features.registerFeature({
            id: "violations",
            options: [{
                id: "violations",
                title: "Violations",
                group: "entry",
                Component: lazy(() => import("@forms/feature-violations").then(module => ({ default: module.ViolationsOption }))),
                rules: { formTypes: ["citation"], statuses: ["draft"] },
                canShow: ({ form }) => !!form.violationListId
            }],
            panels: [{
                id: "violations",
                loadingMessage: "Loading violations...",
                Component: lazy(() => import("@forms/feature-violations").then(module => ({ default: module.ViolationsContents })))
            }]
        });

        features.registerFeature({
            id: "presets",
            options: [{
                id: "presets",
                title: "Apply a preset",
                group: "entry",
                Component: lazy(() => import("./components/options").then(module => ({ default: module.PresetsOption }))),
                rules: { roles: ["author"], statuses: ["draft"] },
                canShow: ({ dataManager, form }) => form.mode === "editable" && !!dataManager?.readPresets
            }],
            panels: [{
                id: "presets",
                loadingMessage: "Loading presets...",
                Component: lazy(() => import("./components/panel/presets-contents").then(module => ({ default: module.PresetsContents })))
            }]
        });

        features.registerFeature({
            id: "dictation",
            options: [{
                id: "dictation",
                title: "Dictate",
                group: "entry",
                Component: lazy(() => import("./components/options").then(module => ({ default: module.DictationOption }))),
                rules: { statuses: ["draft"] },
                dependencies: [IDictationController],
                // offered only where the host gave something to hear the officer with
                canShow: ({ controllers, form }) => controllers.getController<IDictationController>(IDictationController).canDictate && form.mode === "editable"
            }],
            panels: [{ id: "dictation", Component: DictationContents }]
        });

        features.registerFeature({
            id: "new-form",
            options: [{
                id: "new-form",
                title: "Start a new report",
                group: "report",
                Component: lazy(() => import("./components/options").then(module => ({ default: module.NewFormOption }))),
                rules: { roles: ["author"] }
            }]
        });

        // registered right after the new report, so the two ways to start a report sit together
        features.registerFeature({
            id: "create-report",
            options: [{
                id: "create-report",
                title: "Start a report for a person",
                group: "report",
                Component: lazy(() => import("./components/options").then(module => ({ default: module.CreateReportOption }))),
                rules: { formTypes: ["crash"], roles: ["author"] },
                // a form that says who another report can be written for, and a host with a form to write it on that can keep it
                canShow: ({ dataManager, form }) => !!dataManager?.createReport && !!dataManager.childForms?.length && form.getPrefillCandidates().length > 0
            }],
            panels: [{ id: "create-report", Component: CreateReportContents }]
        });

        features.registerFeature({
            id: "report-data",
            options: [{
                id: "report-data",
                title: "View report data",
                group: "report",
                Component: lazy(() => import("./components/options").then(module => ({ default: module.ReportDataOption }))),
                // off unless a host turns it on, for its developers and administrators
                rules: { enabled: false },
                canShow: ({ form }) => reportEditorService.canExtractData(form)
            }]
        });

        features.registerFeature({
            id: "details",
            options: [{ id: "details", title: "Report details", group: "report", Component: lazy(() => import("./components/options").then(module => ({ default: module.DetailsOption }))) }],
            panels: [{ id: "details", Component: DetailsContents }]
        });
        features.registerFeature({
            id: "audit",
            options: [{ id: "audit", title: "History", group: "report", Component: lazy(() => import("./components/options").then(module => ({ default: module.AuditOption }))) }],
            panels: [{ id: "audit", Component: AuditContents }]
        });
        features.registerFeature({ id: "printing", options: [{ id: "print", title: "Print", group: "report", Component: lazy(() => import("@forms/feature-printing").then(module => ({ default: module.PrintOption }))) }] });
        features.registerFeature({
            id: "layout",
            options: [{
                id: "layout",
                title: "Switch between paper and the wizard",
                group: "display",
                Component: lazy(() => import("./components/options").then(module => ({ default: module.LayoutOption }))),
                // crash reports have no wizard yet
                rules: { formTypes: ["citation", "warning"] },
                // a reviewer reads the whole report, so review is always on paper
                canShow: ({ form }) => form.mode !== "reviewable"
            }]
        });
        features.registerFeature({ id: "day-night-mode", options: [{ id: "day-night-mode", title: "Toggle day/night mode", group: "display", Component: lazy(() => import("./components/options").then(module => ({ default: module.DayNightModeOption }))) }] });

        // the kinds the packages beneath the report editor add, which the audit cannot see
        const descriptions = services.get<IAuditDescriptionService>(IAuditDescriptionService);
        descriptions.register("comment-added", ({ target }) => ({ category: "review", title: "Commented", detail: target }));
        descriptions.register("comment-resolved", ({ target }) => ({ category: "review", title: "Resolved a comment", detail: target }));
        descriptions.register("comment-reopened", ({ target }) => ({ category: "review", title: "Reopened a comment", detail: target }));
        descriptions.register("cross-check-run", ({ suggestionCount }) => ({ category: "review", title: "The assistant read the report", detail: suggestionCount === 1 ? "1 suggestion" : `${suggestionCount} suggestions` }));
        descriptions.register("preset-applied", ({ fields, preset }) => ({ category: "changes", title: `Applied preset ${preset}`, fields }));
        descriptions.register("session-restored", ({ fields }) => ({ category: "changes", title: "Restored unsaved work", fields }));
        descriptions.register("violations-added", ({ codes, fields }) => ({ category: "changes", title: codes.length === 1 ? "Added a violation" : `Added ${codes.length} violations`, detail: codes.join(", "), fields }));

        // lets a host register its own feature, or describe its own kinds, before anything renders
        await next();
    }
}
