import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FShowIn from "../../src/components/show-in/show-in";

describe("FShowIn", () => {
    it("tags its content with the layout it shows in, which the theme hides in the other", () => {
        expect(renderToStaticMarkup(createElement(FShowIn, { layout: "paper" }, "VIOLATOR"))).toBe('<div class="f-show-in f-show-in--paper">VIOLATOR</div>');
        expect(renderToStaticMarkup(createElement(FShowIn, { layout: "wizard" }, "Tap a box"))).toBe('<div class="f-show-in f-show-in--wizard">Tap a box</div>');
    });
});
