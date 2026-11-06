// @vitest-environment jsdom
import { act, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";

import FFieldTextArea from "../../src/components/field-textarea/field-textarea";
import { dictationEvent, IDictationEventDetail } from "../../src/controllers/dictation-controller";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

/** Sends a box what was spoken, as the dictation controller would; undefined when nothing answered. */
async function send(element: Element, text?: string): Promise<boolean | undefined> {
    let answer: Promise<boolean> | undefined;
    const detail: IDictationEventDetail = { text, respond: isAccepted => { answer = isAccepted; } };
    act(() => { element.dispatchEvent(new CustomEvent(dictationEvent, { detail })); });

    let result: boolean | undefined;
    await act(async () => { result = await answer; });

    return result;
}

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

    it("is bold by default, and can be normal weight", () => {
        expect(render()).toContain("fw-bold");
        expect(render({ fontWeight: "normal" })).toContain("fw-normal");
        expect(render({ fontWeight: "normal" })).not.toContain("fw-bold");
    });

    it("keeps its own font size, unless given one", () => {
        expect(render()).not.toContain("f-field-textarea--size-");
        expect(render({ fontSize: "5" })).toContain("f-field-textarea--size-5");
    });

    it("limits how much can be typed, and takes a margin", () => {
        const markup = render({ margin: { bottom: 8 }, maxlength: 200 });

        expect(markup).toContain('maxLength="200"');
        expect(markup).toContain("margin-bottom:8px");
    });

    describe("dictation", () => {
        const mountArea = (props: Parameters<typeof FFieldTextArea>[0]) => mountElement(createElement(FFieldTextArea, props)).container.querySelector("textarea")!;

        it("adds what was spoken to the end, a sentence at a time", async () => {
            const onChange = vi.fn();

            expect(await send(mountArea({ id: "narrative", value: "Unit 1 was stopped.", onChange }), "Unit 2 struck it.")).toBe(true);
            expect(onChange).toHaveBeenLastCalledWith("Unit 1 was stopped. Unit 2 struck it.");

            await send(mountArea({ id: "empty", onChange }), "Unit 1 was stopped.");
            expect(onChange).toHaveBeenLastCalledWith("Unit 1 was stopped.");
        });

        it("refuses what would run past its length, and empties itself when sent nothing", async () => {
            const onChange = vi.fn();

            expect(await send(mountArea({ id: "note", maxlength: 10, value: "Short", onChange }), "and too long")).toBe(false);
            expect(onChange).not.toHaveBeenCalled();

            await send(mountArea({ id: "note", value: "Short", onChange }));
            expect(onChange).toHaveBeenLastCalledWith("");
        });

        it("refuses a name said with nothing after it, as it needs a value", async () => {
            const onChange = vi.fn();

            expect(await send(mountArea({ id: "narrative", value: "Unit 1 was stopped.", onChange }), "")).toBe(false);
            expect(onChange).not.toHaveBeenCalled();
        });

        it("takes none while disabled", async () => {
            const area = mountArea({ disabled: true, id: "narrative" });

            expect(area.hasAttribute("data-dictation-target")).toBe(false);
            expect(await send(area, "words")).toBeUndefined();
        });
    });
});
