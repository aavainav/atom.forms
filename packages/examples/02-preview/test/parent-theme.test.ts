import { afterEach, describe, expect, it, vi } from "vitest";
import { ThemeService } from "@forms/feature-day-night-mode";

import { followParentTheme } from "../src/parent-theme";

/** Sends the preview a message, from the page framing it unless another source is given. */
function send(data: unknown, source: MessageEventSource | null = window.parent): void {
    window.dispatchEvent(new MessageEvent("message", { data, source }));
}

describe("followParentTheme", () => {
    let stop = (): void => undefined;

    afterEach(() => {
        stop();
        window.history.replaceState(null, "", "/");
        document.documentElement.removeAttribute("data-bs-theme");
    });

    it("draws the theme the address names", () => {
        window.history.replaceState(null, "", "/?theme=dark");
        const themeService = new ThemeService();

        stop = followParentTheme(themeService);

        expect(themeService.theme).toBe("dark");
        expect(document.documentElement.getAttribute("data-bs-theme")).toBe("dark");
    });

    it("passes over an address naming a theme there isn't", () => {
        window.history.replaceState(null, "", "/?theme=sepia");
        const themeService = new ThemeService();

        stop = followParentTheme(themeService);

        expect(themeService.theme).toBe("light");
        expect(document.documentElement.hasAttribute("data-bs-theme")).toBe(false);
    });

    it("follows each theme the framing page sends", () => {
        const themeService = new ThemeService();
        stop = followParentTheme(themeService);

        send({ theme: "dark", type: "theme" });
        expect(themeService.theme).toBe("dark");

        send({ theme: "light", type: "theme" });
        expect(themeService.theme).toBe("light");
    });

    it("passes over a message that isn't a theme, or that another page sent", () => {
        const themeService = new ThemeService();
        stop = followParentTheme(themeService);

        send({ theme: "sepia", type: "theme" });
        send("dark");
        send({ theme: "dark", type: "theme" }, null);

        expect(themeService.theme).toBe("light");
    });

    it("tells the framing page once it is listening", () => {
        // under test the page is unframed, and so its own parent
        const post = vi.spyOn(window.parent, "postMessage").mockImplementation(() => undefined);

        stop = followParentTheme(new ThemeService());

        expect(post).toHaveBeenCalledWith({ type: "ready" }, "*");
    });

    it("stops following once told to", () => {
        const themeService = new ThemeService();
        followParentTheme(themeService)();

        send({ theme: "dark", type: "theme" });

        expect(themeService.theme).toBe("light");
    });
});
