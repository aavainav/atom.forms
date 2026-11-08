// @vitest-environment jsdom
import { act, createElement, createRef, Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount as mountElement, settle } from "@common/testing";

import FFieldInput from "../../src/components/field-input/field-input";
import { dictationEvent, IDictationEventDetail } from "../../src/controllers/dictation-controller";
import { IFieldInputComponent, IFieldInputFilterTarget } from "../../src/components/field-input/field-input";
import { IFilterable, IFilterRef } from "../../src/utils/filterable";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

type Props = Parameters<typeof FFieldInput>[0];

/** Sends a box what was spoken, as the dictation controller would; undefined when nothing answered. */
async function send(element: Element, text?: string): Promise<boolean | undefined> {
    let answer: Promise<boolean> | undefined;
    const detail: IDictationEventDetail = { text, respond: isAccepted => { answer = isAccepted; } };
    act(() => { element.dispatchEvent(new CustomEvent(dictationEvent, { detail })); });

    let result: boolean | undefined;
    await act(async () => { result = await answer; });

    return result;
}

function mount(props: Props = {}) {
    const ref = createRef<IFieldInputComponent>();
    const input = (next: Props) => createElement(FFieldInput, { ...next, ref });
    const mounted = mountElement(input(props));
    const { container, unmount } = mounted;
    const render = (next: Props = props): void => mounted.render(input(next));

    return { container, input: () => container.querySelector("input")!, ref, render, unmount };
}

/** Types into an input the way a user would; React ignores a value set straight on the element. */
function type(input: HTMLInputElement, value: string): void {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

    act(() => {
        setValue.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
    });
}

function press(input: HTMLInputElement, type: "keydown" | "keypress" | "keyup", key: string): KeyboardEvent {
    const event = new KeyboardEvent(type, { bubbles: true, cancelable: true, charCode: key.length === 1 ? key.charCodeAt(0) : 0, key });
    act(() => { input.dispatchEvent(event); });

    return event;
}

function blur(input: HTMLInputElement): void {
    act(() => { input.dispatchEvent(new FocusEvent("focusout", { bubbles: true })); });
}

describe("FFieldInput", () => {
    describe("what it shows", () => {
        it("shows the value it is given", () => {
            expect(mount({ value: "Dana" }).input().value).toBe("Dana");
        });

        it("shows nothing for no value", () => {
            expect(mount().input().value).toBe("");
        });

        it("shows a number or a boolean as text", () => {
            expect(mount({ value: 42 }).input().value).toBe("42");
            expect(mount({ value: true }).input().value).toBe("true");
        });

        it("shows a value the way its converter says to", () => {
            const converter = { fromPropertyValue: (value: unknown) => `#${value}` };

            expect(mount({ converter, value: 7 }).input().value).toBe("#7");
        });

        it("shows a value formatted the way its formatter says to", () => {
            expect(mount({ formatter: value => value.toUpperCase(), value: "dana" }).input().value).toBe("DANA");
        });

        it("follows the value when it changes from outside", () => {
            const { input, render } = mount({ value: "Dana" });

            render({ value: "Riley" });

            expect(input().value).toBe("Riley");
        });
        /** A value written from outside -- dictation, a drop, a preset -- would otherwise show the old text for a commit. */
        it("shows a value changed from outside in the commit that brings it, not one later", () => {
            let commits = 0;
            const box = (value: string) => createElement(Profiler, { id: "box", onRender: () => { commits += 1; } }, createElement(FFieldInput, { value }));
            const { container, render } = mountElement(box("Dana"));
            commits = 0;

            render(box("Riley"));

            expect(commits).toBe(1);
            expect(container.querySelector("input")!.value).toBe("Riley");
        });

        it("has an id, a type and a maximum length and value it is given", () => {
            const { input } = mount({ id: "name", max: "10", maxlength: "5", type: "email" });

            expect(input().id).toBe("name");
            expect(input().type).toBe("email");
            expect(input().maxLength).toBe(5);
            expect(input().max).toBe("10");
        });

        it("shows its placeholder, and not while it is disabled", () => {
            expect(mount({ placeholder: "Last name" }).input().placeholder).toBe("Last name");
            expect(mount({ disabled: true, placeholder: "Last name" }).input().placeholder).toBe("");
        });

        it("can be disabled, marked valid, or marked by the worst issue on its field", () => {
            expect(mount({ disabled: true }).input().disabled).toBe(true);
            expect(mount({ issueSeverity: RuleIssueSeverity.error }).input().classList.contains("is-invalid")).toBe(true);
            expect(mount({ issueSeverity: RuleIssueSeverity.warning }).input().classList.contains("is-warning")).toBe(true);
            expect(mount({ valid: true }).input().classList.contains("is-valid")).toBe(true);
        });

        /** The theme fills it, so a closed box can be shaded while the report is edited; a utility's !important would win. */
        it("leaves its fill to the theme, open or closed", () => {
            expect(mount().input().classList.contains("bg-transparent")).toBe(false);
            expect(mount({ disabled: true }).input().classList.contains("bg-transparent")).toBe(false);
        });

        it("announces an error as invalid, and a warning or no issue not", () => {
            expect(mount({ issueSeverity: RuleIssueSeverity.error }).input().getAttribute("aria-invalid")).toBe("true");
            expect(mount({ issueSeverity: RuleIssueSeverity.warning }).input().hasAttribute("aria-invalid")).toBe(false);
            expect(mount().input().hasAttribute("aria-invalid")).toBe(false);
        });

        it("is bold by default, and can be normal weight or take a class of its own", () => {
            expect(mount().input().classList.contains("fw-bold")).toBe(true);
            expect(mount({ fontWeight: "normal" }).input().classList.contains("fw-normal")).toBe(true);
            expect(mount({ className: "extra" }).input().classList.contains("extra")).toBe(true);
        });

        it("keeps its own font size, unless given one", () => {
            expect(mount().input().className).not.toContain("f-field-input--size-");
            expect(mount({ fontSize: "3" }).input().classList.contains("f-field-input--size-3")).toBe(true);
        });

        it("sits its value at the start by default, and where it is told to", () => {
            expect(mount().input().classList.contains("text-start")).toBe(true);
            expect(mount({ textAlignment: "center" }).input().classList.contains("text-center")).toBe(true);
        });

        it("is padded to sit under its label by default, and takes a margin and a padding of its own", () => {
            expect(mount().input().style.paddingTop).toBe("16px");
            expect(mount({ padding: { top: 2 } }).input().style.paddingTop).toBe("2px");
            expect(mount({ margin: { bottom: 5 } }).input().style.marginBottom).toBe("5px");
        });

        it("has its autocomplete on by default, turned off by asking, and turned off for a lookup", () => {
            expect(mount().input().autocomplete).toBe("on");
            expect(mount({ autocomplete: "off" }).input().autocomplete).toBe("off");
            expect(mount({ async: { input: async () => "" } }).input().autocomplete).toBe("off");
        });

        it("is focused when it mounts, if asked", () => {
            const plain = mount().input();
            expect(document.activeElement).not.toBe(plain);

            const focused = mount({ autofocus: true }).input();
            expect(document.activeElement).toBe(focused);
        });
    });

    describe("a date", () => {
        it("is a date input when it has a value", () => {
            expect(mount({ type: "date", value: "2026-09-20" }).input().type).toBe("date");
        });

        it("is a date input while it is empty and can be edited", () => {
            expect(mount({ type: "date" }).input().type).toBe("date");
        });

        it("is plain text while it is empty and disabled, since a disabled empty date would still show its own mm/dd/yyyy hint", () => {
            expect(mount({ disabled: true, type: "date" }).input().type).toBe("text");
        });

        it("stays a date while it is disabled and has a value", () => {
            expect(mount({ disabled: true, type: "date", value: "2026-09-20" }).input().type).toBe("date");
        });
    });

    describe("typing", () => {
        it("says what was typed, as the value and as the raw input", () => {
            const onChange = vi.fn();
            const onInput = vi.fn();
            const { input } = mount({ onChange, onInput });

            type(input(), "Dana");

            expect(onChange).toHaveBeenCalledWith("Dana");
            expect(onInput).toHaveBeenCalledWith("Dana");
        });

        it("turns what is typed into capitals when told to, keeping the cursor where it was", () => {
            const onChange = vi.fn();
            const { input } = mount({ onChange, textCase: "uppercase" });
            const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

            act(() => {
                setValue.call(input(), "dana");
                input().setSelectionRange(2, 2);
                input().dispatchEvent(new Event("input", { bubbles: true }));
            });

            expect(onChange).toHaveBeenCalledWith("DANA");
            expect(input().value).toBe("DANA");
            expect(input().selectionStart).toBe(2);
        });

        it("leaves a number box's input as typed, even when told to use capitals", () => {
            const onChange = vi.fn();
            const { input } = mount({ onChange, textCase: "uppercase", type: "number" });

            type(input(), "12");

            expect(onChange).toHaveBeenCalledWith("12");
        });

        it("says what was typed as the value its converter makes of it", () => {
            const onChange = vi.fn();
            const { input } = mount({ converter: { toPropertyValue: value => Number(value) }, onChange });

            type(input(), "42");

            expect(onChange).toHaveBeenCalledWith(42);
        });

        it("says nothing when what is typed is what it already shows", () => {
            const onChange = vi.fn();
            const { input } = mount({ onChange, value: "Dana" });

            type(input(), "Dana");

            expect(onChange).not.toHaveBeenCalled();
        });

        it("says it was cleared when what was typed is nothing", () => {
            const onClear = vi.fn();
            const { input } = mount({ onClear, value: "Dana" });

            type(input(), "");

            expect(onClear).toHaveBeenCalledTimes(1);
        });

        it("hands key events to whoever asked for them", () => {
            const onKeyDown = vi.fn();
            const onKeyUp = vi.fn();
            const { input } = mount({ onKeyDown, onKeyUp });

            press(input(), "keydown", "a");
            press(input(), "keyup", "a");

            expect(onKeyDown).toHaveBeenCalledTimes(1);
            expect(onKeyUp).toHaveBeenCalledTimes(1);
        });
    });

    describe("which keys it accepts", () => {
        it("accepts every key by default", () => {
            const { input } = mount();

            expect(press(input(), "keypress", "a").defaultPrevented).toBe(false);
            expect(press(input(), "keypress", "7").defaultPrevented).toBe(false);
            expect(press(input(), "keypress", "-").defaultPrevented).toBe(false);
        });

        it("refuses letters when it takes only numbers, but accepts the symbols it is given", () => {
            const { input } = mount({ alphanumeric: false, symbols: ["-"] });

            expect(press(input(), "keypress", "a").defaultPrevented).toBe(true);
            expect(press(input(), "keypress", "7").defaultPrevented).toBe(false);
            expect(press(input(), "keypress", "-").defaultPrevented).toBe(false);
            expect(press(input(), "keypress", "/").defaultPrevented).toBe(true);
        });

        it("refuses digits when it takes only letters", () => {
            const { input } = mount({ number: false });

            expect(press(input(), "keypress", "a").defaultPrevented).toBe(false);
            expect(press(input(), "keypress", "7").defaultPrevented).toBe(true);
        });

        it("hands the key press on to whoever asked for it", () => {
            const onKeyPress = vi.fn();

            press(mount({ onKeyPress }).input(), "keypress", "a");

            expect(onKeyPress).toHaveBeenCalledTimes(1);
        });
    });

    describe("formatting", () => {
        it("formats what is typed as it is typed", () => {
            const onChange = vi.fn();
            const { input } = mount({ formatter: value => value.toUpperCase(), onChange });

            type(input(), "dana");

            expect(input().value).toBe("DANA");
            expect(onChange).toHaveBeenCalledWith("DANA");
        });

        it("puts back what was there when the formatter refuses what was typed", () => {
            const onChange = vi.fn();
            const { input } = mount({ formatter: value => /\d/.test(value) ? undefined : value, onChange });

            type(input(), "ab");
            type(input(), "ab1");

            expect(input().value).toBe("ab");
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(onChange).toHaveBeenCalledWith("ab");
        });

        it("formats once more, in full, when it loses focus", () => {
            const onChange = vi.fn();
            const { input } = mount({ formatter: (value, { partial }) => partial ? value : value.padStart(3, "0"), onChange });

            type(input(), "7");
            blur(input());

            expect(input().value).toBe("007");
            expect(onChange).toHaveBeenLastCalledWith("007");
        });
    });

    describe("clearing", () => {
        it("clears when it loses focus, if asked to", () => {
            const onChange = vi.fn();
            const { input } = mount({ clearOnBlur: true, onChange, value: "Dana" });

            blur(input());

            expect(input().value).toBe("");
            expect(onChange).toHaveBeenCalledWith("");
        });

        it("clears on Escape, if asked to", () => {
            const onClear = vi.fn();
            const { input } = mount({ enableClear: true, onClear, value: "Dana" });

            press(input(), "keydown", "Escape");

            expect(input().value).toBe("");
            expect(onClear).toHaveBeenCalledTimes(1);
        });

        it("does not clear on Escape otherwise", () => {
            const { input } = mount({ value: "Dana" });

            press(input(), "keydown", "Escape");

            expect(input().value).toBe("Dana");
        });

        it("clears from the icon while there is something to clear, if asked to", () => {
            const { container, input } = mount({ enableClear: true, icon: "search", value: "Dana" });

            act(() => container.querySelector<HTMLElement>("i.bi-x")!.click());

            expect(input().value).toBe("");
        });

        it("shows its own icon again once it is empty", () => {
            const { container } = mount({ enableClear: true, icon: "search" });

            expect(container.querySelector("i.bi-x")).toBeNull();
            expect(container.querySelector("i.bi-search")).not.toBeNull();
        });
    });

    describe("the icon", () => {
        it("is drawn beside the input, in the colour it is given", () => {
            const { container } = mount({ icon: "search", iconColor: "danger" });

            expect(container.querySelector(".input-group")).not.toBeNull();
            expect(container.querySelector("i")!.className).toContain("text-danger");
        });

        it("is not drawn when there is none, leaving a bare input", () => {
            const { container } = mount();

            expect(container.querySelector(".input-group")).toBeNull();
            expect(container.firstElementChild!.tagName).toBe("INPUT");
        });

        it("has a tooltip when it is given one", () => {
            const { container } = mount({ icon: "search", iconTooltip: "Search" });

            expect(container.querySelector("[data-bs-toggle=tooltip]")).not.toBeNull();
        });
    });

    describe("a lookup", () => {
        it("starts once what is typed is long enough, handing over what was typed and its value", async () => {
            const lookup = vi.fn(async () => "found");
            const result = vi.fn();
            const onResult = vi.fn();
            const { input } = mount({ async: { input: lookup, result }, onResult });

            type(input(), "abc");
            await settle();

            expect(lookup).toHaveBeenCalledWith("abc", "abc");
            expect(result).toHaveBeenCalledWith("found");
            expect(onResult).toHaveBeenCalledWith("found");
        });

        it("does not start while what is typed is too short", () => {
            const lookup = vi.fn(async () => "found");
            const { input } = mount({ async: { input: lookup } });

            type(input(), "ab");

            expect(lookup).not.toHaveBeenCalled();
        });

        it("waits for as many characters as it is told to", () => {
            const lookup = vi.fn(async () => "found");
            const { input } = mount({ async: { input: lookup, minChars: 5 } });

            type(input(), "abcd");
            expect(lookup).not.toHaveBeenCalled();

            type(input(), "abcde");
            expect(lookup).toHaveBeenCalledTimes(1);
        });

        it("hears nothing from a lookup that another has replaced", async () => {
            const deferred = () => { let resolve!: (value: string) => void; const promise = new Promise<string>(done => { resolve = done; }); return { promise, resolve }; };
            const first = deferred();
            const second = deferred();
            const lookup = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
            const result = vi.fn();
            const { input } = mount({ async: { input: lookup, result } });

            type(input(), "abc");
            type(input(), "abcd");
            second.resolve("second");
            await settle();
            first.resolve("first");
            await settle();

            expect(result).toHaveBeenCalledTimes(1);
            expect(result).toHaveBeenCalledWith("second");
        });

        it("says nothing for a lookup that found nothing", async () => {
            const result = vi.fn();
            const { input } = mount({ async: { input: async () => "", result } });

            type(input(), "abc");
            await settle();

            expect(result).not.toHaveBeenCalled();
        });
    });

    describe("filtering something as it is typed", () => {
        beforeEach(() => { vi.useFakeTimers(); });
        afterEach(() => { vi.useRealTimers(); });

        /** Rows of text to filter, watched: the filter, what it is applied to, and the handle it answers with. */
        function filterTarget() {
            const handle: IFilterRef<string> = { remove: vi.fn<IFilterRef<string>["remove"]>(), replace: vi.fn<IFilterRef<string>["replace"]>() };
            const target = { applyFilter: vi.fn<IFilterable<string>["applyFilter"]>(() => handle), removeFilters: vi.fn<IFilterable<string>["removeFilters"]>() };
            const filter = vi.fn<IFieldInputFilterTarget<string>["filter"]>(() => true);
            const filterFor: IFieldInputFilterTarget<string> = { filter, minChars: 2, target };

            return { filterFor, filter, handle, target };
        }

        it("filters it once what is typed is long enough, by what was typed", () => {
            const { filter, filterFor, target } = filterTarget();
            const { input } = mount({ filterFor });

            type(input(), "ab");
            act(() => { vi.advanceTimersByTime(0); });

            expect(target.applyFilter).toHaveBeenCalledTimes(1);

            const predicate = target.applyFilter.mock.calls[0][0];
            predicate("row");

            expect(filter).toHaveBeenCalledWith("ab", "ab", "row");
        });

        it("does not filter it while what is typed is too short", () => {
            const { filterFor, target } = filterTarget();
            const { input } = mount({ filterFor });

            type(input(), "a");
            act(() => { vi.advanceTimersByTime(0); });

            expect(target.applyFilter).not.toHaveBeenCalled();
        });

        it("filters it by what was typed after it has been prepared", () => {
            const { filter, filterFor, target } = filterTarget();
            const { input } = mount({ filterFor: { ...filterFor, prepare: (value: string) => value.toUpperCase() } });

            type(input(), "ab");
            act(() => { vi.advanceTimersByTime(0); });
            target.applyFilter.mock.calls[0][0]("row");

            expect(filter).toHaveBeenCalledWith("AB", "ab", "row");
        });

        it("replaces the filter as more is typed, rather than adding another", () => {
            const { filterFor, handle, target } = filterTarget();
            const { input } = mount({ filterFor });

            type(input(), "ab");
            act(() => { vi.advanceTimersByTime(0); });
            type(input(), "abc");
            act(() => { vi.advanceTimersByTime(0); });

            expect(target.applyFilter).toHaveBeenCalledTimes(1);
            expect(handle.replace).toHaveBeenCalledTimes(1);
        });

        it("takes the filter off when what is typed is cleared", () => {
            const { filterFor, handle } = filterTarget();
            const { input } = mount({ filterFor });

            type(input(), "ab");
            act(() => { vi.advanceTimersByTime(0); });
            type(input(), "");

            expect(handle.remove).toHaveBeenCalledTimes(1);
        });

        it("takes the filter off when it is removed", () => {
            const { filterFor, handle } = filterTarget();
            const { input, unmount } = mount({ filterFor });

            type(input(), "ab");
            act(() => { vi.advanceTimersByTime(0); });
            unmount();

            expect(handle.remove).toHaveBeenCalledTimes(1);
        });
    });

    describe("its handle", () => {
        it("can be focused from outside", () => {
            const { input, ref } = mount();

            act(() => ref.current!.focus());

            expect(document.activeElement).toBe(input());
        });
    });

    describe("dictation", () => {
        /** Takes digits only, shaped into groups of two, as a mask would. */
        const pairs = (value: string, { partial }: { readonly partial: boolean }): string | undefined => {
            const digits = value.replace(/\s/g, "");
            return /^\d*$/.test(digits) && (partial || digits.length % 2 === 0) ? digits.replace(/(\d{2})(?=\d)/g, "$1-") : undefined;
        };

        it("puts what was spoken in as capitals when told to", async () => {
            const onChange = vi.fn();
            const { input } = mount({ id: "name", onChange, textCase: "uppercase" });

            await send(input(), "dana price");

            expect(onChange).toHaveBeenLastCalledWith("DANA PRICE");
        });

        it("puts what was spoken in, shaped as a finished typed value would be", async () => {
            const onChange = vi.fn();
            const { input } = mount({ formatter: pairs, id: "badge", onChange });

            expect(await send(input(), "12 34")).toBe(true);

            expect(onChange).toHaveBeenLastCalledWith("12-34");
            expect(input().value).toBe("12-34");
        });

        it("refuses what does not fit its shape or its length", async () => {
            const onChange = vi.fn();
            const shaped = mount({ formatter: pairs, id: "badge", onChange });
            const short = mount({ id: "initial", maxlength: 1, onChange });

            expect(await send(shaped.input(), "twelve")).toBe(false);
            expect(await send(short.input(), "RJ")).toBe(false);
            expect(onChange).not.toHaveBeenCalled();
        });

        it("refuses a name said with nothing after it, as it needs a value", async () => {
            const onChange = vi.fn();
            const { input } = mount({ id: "plate", onChange });

            expect(await send(input(), "")).toBe(false);
            expect(onChange).not.toHaveBeenCalled();
        });

        it("empties itself when sent nothing", async () => {
            const onChange = vi.fn();
            const { input } = mount({ id: "plate", value: "4471KD", onChange });

            expect(await send(input())).toBe(true);

            expect(onChange).toHaveBeenLastCalledWith("");
        });

        it("is marked with its field id while it takes dictation", () => {
            expect(mount({ id: "plate" }).input().getAttribute("data-dictation-target")).toBe("plate");
        });

        it("takes none while disabled, as a date, when told not to, or holding no field", async () => {
            for (const props of [{ disabled: true, id: "a" }, { id: "b", type: "date" as const }, { dictation: false, id: "c" }, {}]) {
                const { input } = mount(props);

                expect(input().hasAttribute("data-dictation-target")).toBe(false);
                expect(await send(input(), "words")).toBeUndefined();
            }
        });
    });
});
