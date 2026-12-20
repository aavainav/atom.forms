import { IAuditDescriptionService, AuditModule } from "@forms/feature-audit";
import { IModule, IModuleConfigurator, IServiceRegistration } from "@shrub/core";

import { IAssistantService, AssistantService } from "./services";

/** Registers the assistant's service and words review's audit records; the controllers register themselves with core. */
export class ReviewModule implements IModule {
    readonly name = "review";
    readonly dependencies = [AuditModule];

    configureServices(registration: IServiceRegistration): void {
        registration.register<IAssistantService, AssistantService>(IAssistantService, AssistantService);
    }

    configure({ services }: IModuleConfigurator): void {
        const descriptions = services.get<IAuditDescriptionService>(IAuditDescriptionService);
        descriptions.register("comment-added", ({ target }) => ({ category: "review", title: "Commented", detail: target }));
        descriptions.register("comment-resolved", ({ target }) => ({ category: "review", title: "Resolved a comment", detail: target }));
        descriptions.register("comment-reopened", ({ target }) => ({ category: "review", title: "Reopened a comment", detail: target }));
        descriptions.register("cross-check-run", ({ suggestionCount }) => ({ category: "review", title: "The assistant read the report", detail: suggestionCount === 1 ? "1 suggestion" : `${suggestionCount} suggestions` }));
    }
}
