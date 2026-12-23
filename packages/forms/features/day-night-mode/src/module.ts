import { IModule, IServiceRegistration } from "@shrub/core";

import { IThemeService, ThemeService } from "./services";

/** Registers the service holding the theme the application is drawn in. */
export class DayNightModeModule implements IModule {
    readonly name = "day-night-mode";

    configureServices(registration: IServiceRegistration): void {
        registration.register<IThemeService, ThemeService>(IThemeService, ThemeService);
    }
}
