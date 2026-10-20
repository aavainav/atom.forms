import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FSectionRow } from "../../src/components/section/section-row";

describe("FSectionRow", () => {
    it("marks itself with its place in the collection, around its boxes, so the wizard layout can show it alone", () => {
        expect(renderToStaticMarkup(createElement(FSectionRow, { index: 2 }, createElement("p", undefined, "Fields")))).toBe('<div class="f-section-row" data-row-index="2"><p>Fields</p></div>');
    });
});
