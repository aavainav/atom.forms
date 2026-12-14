// @vitest-environment jsdom
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Tooltip from "bootstrap/js/dist/tooltip";
import { describe, expect, it } from "vitest";
import { mount } from "@common/testing";

import FFieldControl from "../../src/components/field-control/field-control";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

type Props = Parameters<typeof FFieldControl>[0];

const render = (props: Props = {}): string => renderToStaticMarkup(createElement(FFieldControl, props, createElement("input", { id: "name" })));

describe("FFieldControl", () => {
    it("wraps the input it is given in its content area", () => {
        const markup = render();

        expect(markup).toContain('<div class="f-field-control__content"><input id="name"/></div>');
    });

    it("is identified as the control of its field by the id its label is for", () => {
        expect(render({ labelFor: "name" })).toContain('data-field-id="name"');
    });

    /** A box on a black band is filled white. */
    it("is filled with the colour it is given, and left clear otherwise", () => {
        expect(render({ background: "white" })).toContain("f-field-control--white");
        expect(render()).not.toContain("f-field-control--");
    });

    describe("the border", () => {
        it("is drawn on all four edges by default", () => {
            const markup = render();

            expect(markup).toContain("border-top");
            expect(markup).toContain("border-end");
            expect(markup).toContain("border-bottom");
            expect(markup).toContain("border-start");
        });

        it("is drawn only on the edges it is given", () => {
            const markup = render({ borderEdges: ["bottom", "left"] });

            expect(markup).toContain("border-bottom");
            expect(markup).toContain("border-start");
            expect(markup).not.toContain("border-top");
            expect(markup).not.toContain("border-end");
        });

        it("is not drawn when hidden", () => {
            const markup = render({ border: "hidden" });

            expect(markup).toContain("border-0");
            expect(markup).not.toContain("border-top");
        });
    });

    describe("the label", () => {
        it("sits above the control, linked to its input, in capitals", () => {
            const markup = render({ label: "Name", labelFor: "name" });

            expect(markup).toContain('for="name"');
            expect(markup).toContain("f-field-control__label form-label position-absolute text-uppercase");
            expect(markup).toContain("Name");
        });

        it("is drawn only when there is one", () => {
            expect(render()).not.toContain("<label");
        });

        it("can be bold, and can keep its own case or capitalise it", () => {
            expect(render({ label: "Name", labelFontWeight: "bold" })).toContain("fw-bold");
            expect(render({ label: "Name", labelTextCase: "none" })).not.toContain("text-uppercase");
            expect(render({ label: "Name", labelTextCase: "capitalize" })).toContain("text-capitalize");
        });

        it("keeps its own font size, unless given one", () => {
            expect(render({ label: "Name" })).not.toContain("f-field-control__label--size-");
            expect(render({ label: "Name", labelFontSize: "4" })).toContain("f-field-control__label--size-4");
        });

        /** A box on a black band takes white. */
        it("is drawn in the colour it is given, and the page's otherwise", () => {
            expect(render({ label: "Name", labelTextColor: "white" })).toContain("f-field-control__label--white");
            expect(render({ label: "Name" })).not.toContain("f-field-control__label--");
        });

        it("is offset a little from the control by default, and can be moved", () => {
            expect(render({ label: "Name" })).toContain("margin-inline-start:4px");
            expect(render({ label: "Name", labelMargin: { start: 10 } })).toContain("margin-inline-start:10px");
        });

        it("takes a padding", () => {
            expect(render({ label: "Name", labelPadding: { top: 2 } })).toContain("padding-top:2px");
        });

        /** For a box its paper form labels some other way, such as a cell beside it. */
        it("shows in one layout only when told to, and in both otherwise", () => {
            expect(render({ label: "Latitude", labelFor: "name", labelLayout: "wizard" })).toContain('<div class="f-show-in f-show-in--wizard"><label for="name"');
            expect(render({ label: "Latitude", labelLayout: "paper" })).toContain('<div class="f-show-in f-show-in--paper"><label');
            expect(render({ label: "Latitude" })).not.toContain("f-show-in");
        });

        it("marks a required field with an asterisk", () => {
            expect(render({ label: "Name", required: true })).toContain('<span class="text-danger">*</span>');
            expect(render({ label: "Name" })).not.toContain("text-danger");
        });
    });

    it("shows its description beneath the control", () => {
        const markup = render({ description: "As on the licence." });

        expect(markup).toContain('<small class="form-text text-muted d-inline-block">As on the licence.</small>');
        expect(render()).not.toContain("<small");
    });

    it("fixes its width and height, and stops them shrinking", () => {
        const markup = render({ height: 30, width: 200 });

        expect(markup).toContain("width:200px");
        expect(markup).toContain("height:30px");
        expect(markup).toContain("flex-shrink:0");
    });

    it("takes a margin and a padding", () => {
        const markup = render({ margin: { bottom: 6 }, padding: 3 });

        expect(markup).toContain("margin-bottom:6px");
        expect(markup).toContain("padding-top:3px");
    });

    /** The wizard layout draws it under the box; paper keeps the glow alone. */
    it("says what the check found under the box, marked by its severity, and nothing without an issue", () => {
        expect(render({ issue: { message: "Location is required", severity: RuleIssueSeverity.error } })).toContain('<div class="f-field-control__message f-field-control__message--error">Location is required</div>');
        expect(render({ issue: { message: "Check the year", severity: RuleIssueSeverity.warning } })).toContain("f-field-control__message--warning");
        expect(render()).not.toContain("f-field-control__message");
    });

    /** The wizard draws them faded, so they stay put when a check finds an issue. */
    it("says what the box asks for under it, one a line, below any issue", () => {
        const hints = ["MM/DD/YYYY", "Not in the future"];
        const list = '<ul class="f-field-control__hints"><li class="f-field-control__hint">MM/DD/YYYY</li><li class="f-field-control__hint">Not in the future</li></ul>';

        expect(render({ hints })).toContain(list);
        expect(render({ hints, issue: { message: "Date is required", severity: RuleIssueSeverity.error } })).toContain(`Date is required</div>${list}`);
        expect(render({ hints: [] })).not.toContain("f-field-control__hints");
        expect(render()).not.toContain("f-field-control__hints");
    });

    describe("blacked out", () => {
        /** A text box's padding unless given another, so the bar stands where the value is drawn, clear of the label. */
        it("draws a bar named for assistive technology in place of what it holds, under its label", () => {
            const markup = render({ label: "Name", redacted: true });

            expect(markup).toContain("Name");
            expect(markup).toContain('<div class="f-field-control__content"><div class="f-field-control__redaction" role="img" aria-label="Redacted" style="padding-top:16px;padding-inline-end:8px;padding-bottom:4px;padding-inline-start:8px"></div></div>');
            expect(markup).not.toContain("<input");
        });

        /** A large box blacked out solid would print a block of ink, for nothing a lighter mark doesn't say as well. */
        it("draws an outline saying so, with no fill, when told to", () => {
            const markup = render({ label: "Narrative", redacted: true, redactionMark: "outline" });

            expect(markup).toContain('<div class="f-field-control__content"><div class="f-field-control__redaction f-field-control__redaction--outline" role="img" aria-label="Redacted" style="padding-top:16px;padding-inline-end:8px;padding-bottom:4px;padding-inline-start:8px"><span class="f-field-control__redaction-label">Redacted</span></div></div>');
        });

        it("says nothing of its issue or its hints", () => {
            const checked = render({ hints: ["Required"], issue: { message: "Name is required", severity: RuleIssueSeverity.error }, redacted: true });

            expect(checked).toBe(render({ redacted: true }));
        });

        it("opens no tooltip over the bar", () => {
            const area = mount(createElement(FFieldControl, { hints: ["Required"], issue: { message: "Name is required", severity: RuleIssueSeverity.error }, redacted: true }, createElement("input", { id: "name" }))).container.querySelector<HTMLElement>(".f-field-control__content")!;

            expect(area.hasAttribute("data-bs-toggle")).toBe(false);
            expect(Tooltip.getInstance(area)).toBeNull();
        });

        it("puts the bar where the value would sit", () => {
            const markup = render({ redacted: true, redactionMargin: { start: 40 }, redactionPadding: 0 });

            expect(markup).toContain("margin-inline-start:40px");
            expect(markup).toContain("padding-top:0");
        });

        /** The control unmounts under the bar, so its dictation, menu and state start over. */
        it("draws what it holds afresh once the bar is lifted", () => {
            const draw = (redacted: boolean) => createElement(FFieldControl, { redacted }, createElement("input", { id: "name" }));
            const mounted = mount(draw(false));
            const before = mounted.container.querySelector("input");

            mounted.render(draw(true));
            expect(mounted.container.querySelector("input")).toBeNull();

            mounted.render(draw(false));
            expect(mounted.container.querySelector("input")).not.toBeNull();
            expect(mounted.container.querySelector("input")).not.toBe(before);
        });
    });

    describe("on paper, the tooltip", () => {
        const content = (props: Props) => mount(createElement(FFieldControl, props, createElement("input", { id: "name" }))).container.querySelector<HTMLElement>(".f-field-control__content")!;

        it("is not there for a box with nothing to say, which keeps its plain content area", () => {
            const area = content({});

            expect(area.hasAttribute("data-bs-toggle")).toBe(false);
            expect(Tooltip.getInstance(area)).toBeNull();
        });

        it("opens from the content area, saying the issue first and then the hints", () => {
            const area = content({ hints: ["Required", "Not in the future"], issue: { message: "Date is required", severity: RuleIssueSeverity.error } });

            expect(Tooltip.getInstance(area)).not.toBeNull();
            expect(area.querySelector("[hidden]")!.innerHTML).toBe('<div class="f-field-tooltip__message f-field-tooltip__message--error">Date is required</div><ul class="f-field-tooltip__hints"><li>Required</li><li>Not in the future</li></ul>');
        });

        it("marks a warning as a warning", () => {
            expect(content({ issue: { message: "Check the year", severity: RuleIssueSeverity.warning } }).querySelector(".f-field-tooltip__message--warning")).not.toBeNull();
        });
    });
});
