import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FToolbarDivider from "../../src/components/toolbar/toolbar-divider";

describe("FToolbarDivider", () => {
    it("is a vertical separator", () => {
        expect(renderToStaticMarkup(createElement(FToolbarDivider))).toBe('<div class="f-toolbar__divider" role="separator" aria-orientation="vertical"></div>');
    });
});
