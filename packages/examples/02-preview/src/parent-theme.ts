import * as zod from "zod";
import { IThemeService } from "@forms/report-editor";

/** A theme the page framing this one names. */
const themeSchema = zod.enum(["dark", "light"]);

/** What the page framing this one sends as its theme changes: `{ type: "theme", theme: "dark" }`. */
const themeMessageSchema = zod.object({
    theme: themeSchema,
    type: zod.literal("theme")
});

/** Draws the report editor in the theme of the page framing this one: the one its address names (`?theme=dark`), then each one it sends. It tells that page `{ type: "ready" }` once it listens. Answers a function that stops following it. */
export function followParentTheme(themeService: IThemeService): () => void {
    const named = themeSchema.safeParse(new URLSearchParams(window.location.search).get("theme"));
    if (named.success) {
        themeService.setTheme(named.data);
    }

    // only the page framing this one chooses, and only with a message meant as a theme
    const listener = (event: MessageEvent): void => {
        const message = themeMessageSchema.safeParse(event.data);
        if (event.source === window.parent && message.success) {
            themeService.setTheme(message.data.theme);
        }
    };

    window.addEventListener("message", listener);

    // a theme sent while this page was loading went unheard, so the framing page is told when one will be; unframed,
    // the page is its own parent, and passes the message over as it does anything that isn't a theme
    window.parent.postMessage({ type: "ready" }, "*");

    return () => window.removeEventListener("message", listener);
}
