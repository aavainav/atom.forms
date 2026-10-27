import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FSection from "../../src/components/section/section";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { citationPage, createTestForm, violatorSection } from "../fixtures/citation-form";

describe("FSection", () => {
    it("wraps its content as a section", () => {
        const markup = renderToStaticMarkup(createElement(FSection, undefined, createElement("p", undefined, "Fields")));

        expect(markup).toBe('<div class="f-section"><p>Fields</p></div>');
    });

    it("marks itself with its section, so the wizard layout can show it alone", async () => {
        const controller = new ControllerManager().loadForm(await createTestForm());
        const binding = controller.getPageBinding(citationPage, controller.form.getPages()[0].id!).getSection(violatorSection);

        expect(renderToStaticMarkup(createElement(FSection, { binding }))).toContain(`data-section-id="${violatorSection.id}"`);
    });
});
