import { IAuditDescriptionService, AuditModule } from "@forms/feature-audit";
import { IModule, IModuleConfigurator, IServiceRegistration } from "@shrub/core";

import { IPresetService, PresetService } from "./services";

/** Registers the service the presets panel is built on, and words a preset applied for the audit. */
export class PresetsModule implements IModule {
    readonly name = "presets";
    readonly dependencies = [AuditModule];

    configureServices(registration: IServiceRegistration): void {
        registration.register<IPresetService, PresetService>(IPresetService, PresetService);
    }

    configure({ services }: IModuleConfigurator): void {
        const descriptions = services.get<IAuditDescriptionService>(IAuditDescriptionService);
        descriptions.register("preset-applied", ({ fields, preset }) => ({ category: "changes", title: `Applied preset ${preset}`, fields }));
    }
}
