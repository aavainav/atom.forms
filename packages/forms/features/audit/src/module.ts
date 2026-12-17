import { IModule, IServiceRegistration } from "@shrub/core";

import { AuditDescriptionService, AuditService, IAuditDescriptionService, IAuditService } from "./services";

/** Registers the audit services. The controller registers itself with core, and whoever renders a form calls `useAuditRecorder`. */
export class AuditModule implements IModule {
    readonly name = "audit";

    configureServices(registration: IServiceRegistration): void {
        registration.register<IAuditDescriptionService, AuditDescriptionService>(IAuditDescriptionService, AuditDescriptionService);
        registration.register<IAuditService, AuditService>(IAuditService, AuditService);
    }
}
