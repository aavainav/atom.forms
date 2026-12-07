import { lazy } from "react";
import { AuditModule, IAuditDescriptionService } from "@forms/audit";
import { IDictationController } from "@forms/core";
import { FormCatalogModule } from "@forms/catalog";
import { PrintingModule } from "@forms/printing";
import { ValueListsModule } from "@forms/value-lists";
import { IReviewController } from "@forms/review";
import { ViolationsModule } from "@forms/violations";
import { WorkflowModule } from "@forms/workflow";
import { IModule, IModuleConfigurator, IServiceRegistration, SingletonServiceFactory } from "@shrub/core";

import {
    IAssistantService,
    IDictationService,
    IExternalEditorService,
    IModalService,
    INotificationService,
    IPresetSelectorService,
    IPresetService,
    IReportViewerOptionRegistrationService,
    IReportViewerService,
    IReviewService,
    IThemeService,
    IValidationService,
    AssistantService,
    DictationService,
    ExternalEditorService,
    ModalService,
    NotificationService,
    PresetSelectorService,
    PresetService,
    ReportViewerService,
    ReviewService,
    ThemeService,
    ValidationService
} from "./services";

/** The report viewer module: the top of the stack, depending on every package whose capability it offers. */
export class ReportViewerModule implements IModule {
    readonly name = "report-viewer";
    readonly dependencies = [AuditModule, FormCatalogModule, ValueListsModule, ViolationsModule, PrintingModule, WorkflowModule];

    configureServices(registration: IServiceRegistration): void {
        registration.register<IAssistantService, AssistantService>(IAssistantService, AssistantService);
        registration.register<IDictationService, DictationService>(IDictationService, DictationService);
        registration.register<IExternalEditorService, ExternalEditorService>(IExternalEditorService, ExternalEditorService);
        registration.register<IModalService, ModalService>(IModalService, ModalService);
        registration.register<INotificationService, NotificationService>(INotificationService, NotificationService);
        registration.register<IPresetSelectorService, PresetSelectorService>(IPresetSelectorService, PresetSelectorService);
        registration.register<IPresetService, PresetService>(IPresetService, PresetService);

        // one instance behind both interfaces, since reading and registering options share one registry
        const reportViewerServiceFactory = new SingletonServiceFactory(ReportViewerService);
        registration.registerSingleton<IReportViewerService, ReportViewerService>(IReportViewerService, reportViewerServiceFactory);
        registration.registerSingleton<IReportViewerOptionRegistrationService, ReportViewerService>(IReportViewerOptionRegistrationService, reportViewerServiceFactory);

        registration.register<IReviewService, ReviewService>(IReviewService, ReviewService);
        registration.register<IThemeService, ThemeService>(IThemeService, ThemeService);
        registration.register<IValidationService, ValidationService>(IValidationService, ValidationService);
    }

    async configure({ services, next }: IModuleConfigurator): Promise<void> {
        // the built-ins go through the same seam a host's option does, each lazy so its chunk loads only when offered
        const options = services.get<IReportViewerOptionRegistrationService>(IReportViewerOptionRegistrationService);
        const reportViewerService = services.get<IReportViewerService>(IReportViewerService);

        options.registerOption({
            id: "validate",
            title: "Validate",
            group: "checks",
            Component: lazy(() => import("./components/options").then(module => ({ default: module.ValidateOption }))),
            rules: { statuses: ["draft"] }
        });

        options.registerOption({
            id: "review",
            title: "Review comments",
            group: "checks",
            Component: lazy(() => import("./components/options").then(module => ({ default: module.ReviewOption }))),
            rules: { formTypes: ["crash"], roles: ["author", "reviewer"] },
            dependencies: [IReviewController],
            // a reviewer is offered it wherever review can be done, to make the first comment; an author only once there is one to read
            canShow: ({ controllers, dataManager, form, role }) => reportViewerService.canReview(form, dataManager)
                && (role === "reviewer" || controllers.getController<IReviewController>(IReviewController).comments.length > 0)
        });

        options.registerOption({
            id: "violations",
            title: "Violations",
            group: "entry",
            Component: lazy(() => import("@forms/violations").then(module => ({ default: module.ViolationsOption }))),
            rules: { formTypes: ["citation"], statuses: ["draft"] },
            canShow: ({ form }) => !!form.violationListId
        });

        options.registerOption({
            id: "presets",
            title: "Apply a preset",
            group: "entry",
            Component: lazy(() => import("./components/options").then(module => ({ default: module.PresetsOption }))),
            rules: { roles: ["author"], statuses: ["draft"] },
            canShow: ({ dataManager, form }) => form.mode === "editable" && !!dataManager?.readPresets
        });

        options.registerOption({
            id: "dictation",
            title: "Dictate",
            group: "entry",
            Component: lazy(() => import("./components/options").then(module => ({ default: module.DictationOption }))),
            rules: { statuses: ["draft"] },
            dependencies: [IDictationController],
            // offered only where the host gave something to hear the officer with
            canShow: ({ controllers, form }) => controllers.getController<IDictationController>(IDictationController).canDictate && form.mode === "editable"
        });

        options.registerOption({
            id: "new-form",
            title: "Start a new report",
            group: "report",
            Component: lazy(() => import("./components/options").then(module => ({ default: module.NewFormOption }))),
            rules: { roles: ["author"] }
        });

        // registered right after the new report, so the two ways to start a report sit together
        options.registerOption({
            id: "create-report",
            title: "Start a report for a person",
            group: "report",
            Component: lazy(() => import("./components/options").then(module => ({ default: module.CreateReportOption }))),
            rules: { formTypes: ["crash"], roles: ["author"] },
            // a form that says who another report can be written for, and a host with a form to write it on that can keep it
            canShow: ({ dataManager, form }) => !!dataManager?.createReport && !!dataManager.childForms?.length && form.getPrefillCandidates().length > 0
        });

        options.registerOption({
            id: "report-data",
            title: "View report data",
            group: "report",
            Component: lazy(() => import("./components/options").then(module => ({ default: module.ReportDataOption }))),
            // off unless a host turns it on, for its developers and administrators
            rules: { enabled: false },
            canShow: ({ form }) => reportViewerService.canExtractData(form)
        });

        options.registerOption({ id: "details", title: "Report details", group: "report", Component: lazy(() => import("./components/options").then(module => ({ default: module.DetailsOption }))) });
        options.registerOption({ id: "audit", title: "History", group: "report", Component: lazy(() => import("./components/options").then(module => ({ default: module.AuditOption }))) });
        options.registerOption({ id: "print", title: "Print", group: "report", Component: lazy(() => import("@forms/printing").then(module => ({ default: module.PrintOption }))) });
        options.registerOption({
            id: "layout",
            title: "Switch between paper and the wizard",
            group: "display",
            Component: lazy(() => import("./components/options").then(module => ({ default: module.LayoutOption }))),
            // crash reports have no wizard yet
            rules: { formTypes: ["citation", "warning"] },
            // a reviewer reads the whole report, so review is always on paper
            canShow: ({ form }) => form.mode !== "reviewable"
        });
        options.registerOption({ id: "day-night-mode", title: "Toggle day/night mode", group: "display", Component: lazy(() => import("./components/options").then(module => ({ default: module.DayNightModeOption }))) });

        // the kinds the packages beneath the viewer add, which the audit cannot see
        const descriptions = services.get<IAuditDescriptionService>(IAuditDescriptionService);
        descriptions.register("comment-added", ({ target }) => ({ category: "review", title: "Commented", detail: target }));
        descriptions.register("comment-resolved", ({ target }) => ({ category: "review", title: "Resolved a comment", detail: target }));
        descriptions.register("comment-reopened", ({ target }) => ({ category: "review", title: "Reopened a comment", detail: target }));
        descriptions.register("cross-check-run", ({ suggestionCount }) => ({ category: "review", title: "The assistant read the report", detail: suggestionCount === 1 ? "1 suggestion" : `${suggestionCount} suggestions` }));
        descriptions.register("preset-applied", ({ fields, preset }) => ({ category: "changes", title: `Applied preset ${preset}`, fields }));
        descriptions.register("session-restored", ({ fields }) => ({ category: "changes", title: "Restored unsaved work", fields }));
        descriptions.register("violations-added", ({ codes, fields }) => ({ category: "changes", title: codes.length === 1 ? "Added a violation" : `Added ${codes.length} violations`, detail: codes.join(", "), fields }));

        // lets a host register its own option, or describe its own kinds, before anything renders
        await next();
    }
}
