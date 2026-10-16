import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FToolbar from "../../src/components/toolbar/toolbar";

describe("FToolbar", () => {
    it("is a toolbar holding what it is given", () => {
        expect(renderToStaticMarkup(createElement(FToolbar, null, "Save"))).toBe('<div class="f-toolbar">Save</div>');
    });
});
