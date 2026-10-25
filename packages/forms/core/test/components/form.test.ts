import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FForm from "../../src/components/form/form";

describe("FForm", () => {
    it("is identified by the report's id", () => {
        expect(renderToStaticMarkup(createElement(FForm, { id: "form-1" }))).toContain('id="form-1"');
    });

    it("carries no id for a report never saved", () => {
        expect(renderToStaticMarkup(createElement(FForm, { id: undefined }))).not.toContain("id=");
    });

    it("fills the width and height of the viewport", () => {
        expect(renderToStaticMarkup(createElement(FForm, { id: "form-1" }))).toContain("f-form container-fluid min-vh-100");
    });

    it("stacks its children in a column that centres them safely", () => {
        const markup = renderToStaticMarkup(createElement(FForm, { id: "form-1" }, createElement("p", undefined, "Page")));

        expect(markup).toContain('<div class="f-form__body"><p>Page</p></div>');
    });
});
