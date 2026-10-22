import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FWizardAnswers } from "../../src/components/wizard/wizard-answers";

describe("FWizardAnswers", () => {
    it("lists each filled box as its label and what it holds, in order", () => {
        const markup = renderToStaticMarkup(createElement(FWizardAnswers, { answers: [{ label: "Statute", value: "4-5-10" }, { label: "Fine", value: "150" }] }));

        expect(markup).toBe('<dl class="f-wizard-answers"><dt>Statute</dt><dd>4-5-10</dd><dt>Fine</dt><dd>150</dd></dl>');
    });

    it("says so when nothing is filled in", () => {
        expect(renderToStaticMarkup(createElement(FWizardAnswers, { answers: [] }))).toBe('<div class="f-wizard-answers__empty">Nothing filled in</div>');
    });
});
