import { act, createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";

import { DayNightModeOption } from "../../src/components/options/day-night-mode-option";
import { IThemeService, Theme, ThemeService } from "../../src/services/theme";
import { fakeCatalogItem } from "../fixtures/catalog-item";

/** Mounts the option over a real theme service, starting in the theme given. */
function mount(theme: Theme = "light") {
    const themeService = new ThemeService();
    themeService.setTheme(theme);

    const services = createServices(registration => registration.registerInstance(IThemeService, themeService));
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services },
        createElement(DayNightModeOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), onError: () => undefined, showModal: () => undefined, title: "Day/night mode" })));

    return {
        button: () => container.querySelector<HTMLElement>("#day-night-mode-button")!,
        icon: () => container.querySelector("i")!.classList,
        themeService
    };
}

describe("DayNightModeOption", () => {
    // the service stamps the theme onto the document root
    afterEach(() => {
        document.documentElement.removeAttribute("data-bs-theme");
    });

    it("offers night with a moon by day, and day with a sun by night", () => {
        expect(mount("light").icon().contains("bi-moon-stars")).toBe(true);
        expect(mount("dark").icon().contains("bi-sun")).toBe(true);
    });

    it("switches the theme when it is clicked, and its icon follows", () => {
        const { button, icon, themeService } = mount();

        act(() => button().click());

        expect(themeService.theme).toBe("dark");
        expect(icon().contains("bi-sun")).toBe(true);
    });

    it("follows a theme set from elsewhere", () => {
        const { icon, themeService } = mount();

        act(() => themeService.setTheme("dark"));

        expect(icon().contains("bi-sun")).toBe(true);
    });
});
