import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FStatusBar from "../../src/components/status-bar/status-bar";

describe("FStatusBar", () => {
    it("is a status bar holding what it is given", () => {
        expect(renderToStaticMarkup(createElement(FStatusBar, null, "Saved"))).toBe('<footer class="f-status-bar">Saved</footer>');
    });
});
