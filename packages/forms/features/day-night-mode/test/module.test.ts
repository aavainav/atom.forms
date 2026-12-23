import { describe, expect, it } from "vitest";
import { createServices } from "@common/testing";

import { DayNightModeModule } from "../src/module";
import { IThemeService, ThemeService } from "../src/services/theme";

describe("DayNightModeModule", () => {
    it("registers the service that holds the theme", () => {
        const services = createServices(registration => new DayNightModeModule().configureServices(registration));

        expect(services.get<IThemeService>(IThemeService)).toBeInstanceOf(ThemeService);
    });
});
