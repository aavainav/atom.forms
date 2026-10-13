import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FFieldTextArea from "../../src/components/field-textarea/field-textarea";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

const render = (props: Parameters<typeof FFieldTextArea>[0] = {}): string => renderToStaticMarkup(createElement(FFieldTextArea, props));

describe("FFieldTextArea", () => {
    it("holds the text it is given, three lines tall", () => {
        const markup = render({ value: "Wrong date." });

        expect(markup).toContain("Wrong date.");
        expect(markup).toContain('rows="3"');
        expect(markup).toContain("form-control");
    });

    it("shows its placeholder while it is enabled, and hides it once it is disabled", () => {
        expect(render({ placeholder: "Add a comment" })).toContain('placeholder="Add a comment"');
        expect(render({ disabled: true, placeholder: "Add a comment" })).not.toContain("placeholder");
    });

    it("is named for assistive technology by its label", () => {
        expect(render({ label: "Add a comment" })).toContain('aria-label="Add a comment"');
    });

    it("is marked by the worst issue on its field", () => {
        expect(render({ issueSeverity: RuleIssueSeverity.error })).toContain("is-invalid");
        expect(render({ issueSeverity: RuleIssueSeverity.warning })).toContain("is-warning");
        expect(render()).not.toMatch(/is-invalid|is-warning/);
    });

    it("announces an error as invalid, and a warning or no issue not", () => {
        expect(render({ issueSeverity: RuleIssueSeverity.error })).toContain('aria-invalid="true"');
        expect(render({ issueSeverity: RuleIssueSeverity.warning })).not.toContain("aria-invalid");
        expect(render()).not.toContain("aria-invalid");
    });

    it("limits how much can be typed, and takes a margin", () => {
        const markup = render({ margin: { bottom: 8 }, maxlength: 200 });

        expect(markup).toContain('maxLength="200"');
        expect(markup).toContain("margin-bottom:8px");
    });
});
