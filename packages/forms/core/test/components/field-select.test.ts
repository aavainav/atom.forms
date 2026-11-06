// @vitest-environment jsdom
import { act, createElement } from "react";
import { beforeEach, describe, expect, it, vi, MockInstance } from "vitest";
import { fakeMediaQueryList, mount as mountElement, settle, waitFor } from "@common/testing";

import FFieldSelect from "../../src/components/field-select/field-select";
import { dictationEvent, IDictationEventDetail } from "../../src/controllers/dictation-controller";
import { IOptionValue } from "../../src/models/field";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

// popper measures layout, which jsdom does not have, so it is replaced by something that records how it was used
const popper = vi.hoisted(() => {
    const instance = { destroy: vi.fn(), update: vi.fn() };

    return { createPopper: vi.fn(() => instance), detectOverflow: vi.fn(), instance };
});

vi.mock("@popperjs/core", () => ({ createPopper: popper.createPopper, detectOverflow: popper.detectOverflow }));

type Props = Parameters<typeof FFieldSelect>[0];

/** Sends a box what was spoken, as the dictation controller would; undefined when nothing answered. */
async function send(element: Element, text?: string): Promise<boolean | undefined> {
    let answer: Promise<boolean> | undefined;
    const detail: IDictationEventDetail = { text, respond: isAccepted => { answer = isAccepted; } };
    act(() => { element.dispatchEvent(new CustomEvent(dictationEvent, { detail })); });

    let result: boolean | undefined;
    await act(async () => { result = await answer; });

    return result;
}

const alpha: IOptionValue = { value: "A", description: "Alpha" };
const bravo: IOptionValue = { value: "B", description: "Bravo" };
const charlie: IOptionValue = { value: "C", description: "Charlie" };
const options = [alpha, bravo, charlie];

/** Enough to make a list long, holding nothing the searches below look for. */
const fillers: Array<IOptionValue> = Array.from({ length: 20 }, (_, index) => ({ value: `F${index}`, description: `Filler ${index}` }));

/** A list long enough to offer a search box. */
const longOptions = [...options, ...fillers];

function mount(props: Partial<Props> = {}) {
    const select = (next: Partial<Props>) => createElement(FFieldSelect, { options, ...next });
    const mounted = mountElement(select(props));
    const { container } = mounted;
    const render = (next: Partial<Props> = props): void => mounted.render(select(next));
    const toggle = (): HTMLElement => container.querySelector<HTMLElement>(".f-field-select__toggle")!;
    // drawn at the end of the document while it is open, found by the id its toggle names
    const findMenu = (): HTMLElement | null => document.getElementById(toggle().getAttribute("aria-controls") ?? "");
    const items = (): Array<HTMLElement> => Array.from(findMenu()?.querySelectorAll<HTMLElement>(".f-field-select__dropdown-item") ?? []);

    return {
        container,
        findMenu,
        render,
        toggle,
        menu: () => findMenu()!,
        optionTexts: () => items().map(item => item.textContent),
        optionLink: (text: string) => items().find(item => item.textContent === text)!
    };
}

/** Opens the menu, and waits for its options to load. */
async function open(select: ReturnType<typeof mount>): Promise<void> {
    act(() => select.toggle().click());
    await settle();
}

/** Types into an input the way a user would; React ignores a value set straight on the element. */
function type(input: HTMLInputElement, value: string): void {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

    act(() => {
        setValue.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
    });
}

beforeEach(() => {
    popper.createPopper.mockClear();
    popper.instance.destroy.mockClear();
    popper.instance.update.mockClear();
});

describe("FFieldSelect", () => {
    describe("the toggle", () => {
        it("is blank while nothing is selected, unless it is given a placeholder", () => {
            expect(mount().toggle().textContent).toBe("");
            expect(mount({ placeholder: "Choose a make" }).toggle().textContent).toBe("Choose a make");
        });

        it("counts a pair with neither half filled in as no selection at all", () => {
            expect(mount({ placeholder: "Choose a make", value: { value: "", description: "" } }).toggle().textContent).toBe("Choose a make");
        });

        it("has the id it is given, and is marked by the worst issue on its field", () => {
            const { toggle } = mount({ id: "make", issueSeverity: RuleIssueSeverity.error });

            expect(toggle().id).toBe("make");
            expect(toggle().classList.contains("is-invalid")).toBe(true);
            expect(mount({ issueSeverity: RuleIssueSeverity.warning }).toggle().classList.contains("is-warning")).toBe(true);
        });

        it("shows nothing while it is disabled, so that a locked field shows no prompt", () => {
            const { toggle } = mount({ disabled: true, placeholder: "Choose a make" });

            expect(toggle().textContent).toBe("");
            expect(toggle()).toHaveProperty("disabled", true);
        });

        it("keeps showing the placeholder while disabled when it is disabled for want of another field, if asked to", () => {
            expect(mount({ disabled: true, placeholder: "Select a make first", showPlaceholderWhenDisabled: true }).toggle().textContent).toBe("Select a make first");
        });

        it("shows a selection that is disabled all the same", () => {
            expect(mount({ disabled: true, value: alpha }).toggle().textContent).toBe("A - Alpha");
        });

        it.each([
            ["valueAndDescription", "A - Alpha"],
            ["valueOnly", "A"],
            ["descriptionOnly", "Alpha"]
        ] as const)("shows the selection in the %s format as %s", (format, expected) => {
            expect(mount({ format, value: alpha }).toggle().textContent).toBe(expected);
        });

        it("shows a single selection of several, and counts more than one", () => {
            expect(mount({ multiple: true, value: [alpha] }).toggle().textContent).toBe("A - Alpha");
            expect(mount({ multiple: true, value: [alpha, bravo] }).toggle().textContent).toBe("2 selected");
        });

        /** A text box's padding, so a select's value lines up with a text box's beside it. */
        it("pads its value as a text box does, unless given a padding, which replaces it side by side", () => {
            const value = (select: ReturnType<typeof mount>) => select.container.querySelector<HTMLElement>(".f-field-select__value")!;

            expect(value(mount()).style.paddingTop).toBe("16px");
            expect(value(mount()).style.paddingBottom).toBe("4px");
            expect(value(mount({ padding: { top: 0 } })).style.paddingTop).toBe("0px");
            expect(value(mount({ padding: { top: 0 } })).style.paddingBottom).toBe("4px");
        });

        it("sits its value at the start by default, and where it is told to", () => {
            const value = (select: ReturnType<typeof mount>) => select.container.querySelector(".f-field-select__value")!;

            expect(value(mount()).classList.contains("text-start")).toBe(true);
            expect(value(mount({ textAlignment: "center" })).classList.contains("text-center")).toBe(true);
        });

        it("keeps its value's own font size, unless given one", () => {
            const value = (select: ReturnType<typeof mount>) => select.container.querySelector(".f-field-select__value")!;

            expect(value(mount()).className).not.toContain("f-field-select__value--size-");
            expect(value(mount({ fontSize: "4" })).classList.contains("f-field-select__value--size-4")).toBe(true);
        });

        it("marks its value as the placeholder while nothing is chosen", () => {
            const value = (select: ReturnType<typeof mount>) => select.container.querySelector(".f-field-select__value")!;

            expect(value(mount({ placeholder: "Choose a make" })).classList.contains("f-field-select__placeholder")).toBe(true);
            expect(value(mount({ value: alpha })).classList.contains("f-field-select__placeholder")).toBe(false);
        });

        /** A locked box should not invite a click it can't act on. */
        it("draws its caret while enabled, and none while disabled", () => {
            expect(mount().toggle().querySelector(".f-field-select__caret")).not.toBeNull();
            expect(mount({ disabled: true }).toggle().querySelector(".f-field-select__caret")).toBeNull();
        });

        it("refuses a list of values when it takes only one", () => {
            vi.spyOn(console, "error").mockImplementation(() => undefined);

            expect(() => mountElement(createElement(FFieldSelect, { options, value: [alpha] }))).toThrow("multiple must be true if value is an array.");
        });
    });

    describe("the menu", () => {
        it("is not drawn to begin with, and opens when the toggle is clicked", async () => {
            const select = mount();

            expect(select.findMenu()).toBeNull();
            expect(select.toggle().getAttribute("aria-expanded")).toBe("false");

            await open(select);

            expect(select.menu().classList.contains("show")).toBe(true);
            expect(select.toggle().getAttribute("aria-expanded")).toBe("true");
        });

        it("is drawn at the end of the document, out of reach of a form that scrolls", async () => {
            const select = mount();

            await open(select);

            expect(select.menu().parentElement).toBe(document.body);
        });

        it("lists every option, with its value and description, once it has loaded", async () => {
            const select = mount();

            act(() => select.toggle().click());
            expect(select.menu().textContent).toContain("Loading...");

            await settle();

            expect(select.optionTexts()).toEqual(["A - Alpha", "B - Bravo", "C - Charlie"]);
        });

        it("says so when there is nothing to choose from", async () => {
            const select = mount({ options: [] });

            await open(select);

            expect(select.menu().textContent).toContain("No results found");
        });

        it("places the menu with popper, on whichever side of its box has more room", async () => {
            await open(mount());

            expect(popper.createPopper).toHaveBeenCalledWith(expect.anything(), expect.anything(), {
                modifiers: [{ name: "flip", enabled: false }, expect.objectContaining({ name: "fitToRoom" })],
                placement: "bottom-start"
            });
        });

        it("lets the menu go when it closes", async () => {
            const select = mount();

            await open(select);
            act(() => select.toggle().click());

            expect(select.findMenu()).toBeNull();
            expect(popper.instance.destroy).toHaveBeenCalled();
        });

        it("closes when something outside it is clicked", async () => {
            const select = mount();
            await open(select);

            act(() => document.body.click());

            expect(select.findMenu()).toBeNull();
        });

        it("stays open when something inside it is clicked", async () => {
            const select = mount();
            await open(select);

            act(() => select.menu().querySelector<HTMLElement>(".f-field-select__options")!.click());

            expect(select.menu().classList.contains("show")).toBe(true);
        });

        /** A menu opened on one side of the breakpoint is not redrawn for the other. */
        it("closes when the window crosses the phone breakpoint", async () => {
            let listener: EventListenerOrEventListenerObject | undefined;

            vi.stubGlobal("matchMedia", (query: string): MediaQueryList => ({
                ...fakeMediaQueryList(query, false),
                addEventListener: (_type: string, added: EventListenerOrEventListenerObject) => { listener = added; }
            }));

            const select = mount();
            await open(select);

            act(() => {
                if (typeof listener === "function") {
                    listener(new Event("change"));
                }
            });

            expect(select.findMenu()).toBeNull();
        });

        it("closes on Escape, handing the cursor back to its box", async () => {
            const select = mount();
            await open(select);

            act(() => { select.menu().dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Escape" })); });

            expect(select.findMenu()).toBeNull();
            expect(document.activeElement).toBe(select.toggle());
        });
    });

    describe("loading the options", () => {
        it("does not ask for them until the menu is opened", () => {
            const load = vi.fn(async () => options);

            mount({ options: load });

            expect(load).not.toHaveBeenCalled();
        });

        it("asks for them when the menu is opened, for the value of the field they hang off", async () => {
            const load = vi.fn(async () => options);
            const select = mount({ options: load, parentValue: "SC" });

            await open(select);

            expect(load).toHaveBeenCalledWith("SC");
            expect(select.optionTexts()).toEqual(["A - Alpha", "B - Bravo", "C - Charlie"]);
        });

        it("asks again when the field they hang off changes", async () => {
            const load = vi.fn(async () => options);
            const select = mount({ options: load, parentValue: "SC" });
            await open(select);

            select.render({ options: load, parentValue: "GA" });
            await settle();

            expect(load).toHaveBeenLastCalledWith("GA");
        });
    });

    describe("a list that fails to load", () => {
        const offline = new Error("offline");
        let consoleError: MockInstance<typeof console.error>;

        /** The menu's failure message, if it shows one. */
        const failure = (select: ReturnType<typeof mount>) => select.findMenu()?.querySelector(".f-field-select__load-failed") ?? null;
        const tryAgain = (select: ReturnType<typeof mount>) => failure(select)!.querySelector("button")!;

        beforeEach(() => {
            consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
        });

        it("says it couldn't load, rather than loading for good, and logs why", async () => {
            const select = mount({ options: vi.fn(async () => { throw offline; }) });

            await open(select);

            expect(failure(select)?.textContent).toContain("Couldn't load options.");
            expect(select.menu().textContent).not.toContain("Loading...");
            expect(consoleError).toHaveBeenCalledWith(expect.any(String), offline);
        });

        it("loads again when asked to try again", async () => {
            const load = vi.fn<() => Promise<IOptionValue[]>>().mockRejectedValueOnce(offline).mockResolvedValue(options);
            const select = mount({ options: load });
            await open(select);

            act(() => tryAgain(select).click());
            await settle();

            expect(load).toHaveBeenCalledTimes(2);
            expect(failure(select)).toBeNull();
            expect(select.optionTexts()).toEqual(["A - Alpha", "B - Bravo", "C - Charlie"]);
        });

        it("loads again when the menu is closed and opened again", async () => {
            const load = vi.fn<() => Promise<IOptionValue[]>>().mockRejectedValueOnce(offline).mockResolvedValue(options);
            const select = mount({ options: load });
            await open(select);

            await open(select); // closes it
            await open(select);

            expect(load).toHaveBeenCalledTimes(2);
            expect(select.optionTexts()).toEqual(["A - Alpha", "B - Bravo", "C - Charlie"]);
        });

        it("shows the failure, not the last parent's list, when a dependent list fails to reload", async () => {
            const load = vi.fn(async (parentValue?: string) => {
                if (parentValue === "GA") {
                    throw offline;
                }

                return options;
            });
            const select = mount({ options: load, parentValue: "SC" });
            await open(select);

            select.render({ options: load, parentValue: "GA" });
            await settle();

            expect(select.optionTexts()).toEqual([]);
            expect(failure(select)).not.toBeNull();
        });
    });

    describe("choosing", () => {
        it("says which option was chosen, and closes the menu", async () => {
            const onChange = vi.fn();
            const select = mount({ onChange });
            await open(select);

            act(() => select.optionLink("B - Bravo").click());

            expect(onChange).toHaveBeenCalledWith(bravo);
            expect(select.findMenu()).toBeNull();
        });

        it("does not follow the link an option is", async () => {
            const select = mount();
            await open(select);
            const event = new MouseEvent("click", { bubbles: true, cancelable: true });

            act(() => { select.optionLink("B - Bravo").dispatchEvent(event); });

            expect(event.defaultPrevented).toBe(true);
        });

        it("marks the option that is selected", async () => {
            const select = mount({ value: bravo });
            await open(select);

            expect(select.optionLink("B - Bravo").querySelector(".f-field-select__check")).not.toBeNull();
            expect(select.optionLink("A - Alpha").querySelector(".f-field-select__check")).toBeNull();
            expect(select.optionLink("B - Bravo").firstElementChild?.classList.contains("f-field-select__check")).toBe(true);
        });

        it("adds an option to those selected when it takes several, and stays open for more", async () => {
            const onChange = vi.fn();
            const select = mount({ multiple: true, onChange, value: [alpha] });
            await open(select);

            act(() => select.optionLink("B - Bravo").click());

            expect(onChange).toHaveBeenCalledWith([alpha, bravo]);
            expect(select.menu().classList.contains("show")).toBe(true);
        });

        it("takes an option away from those selected when it is chosen again", async () => {
            const onChange = vi.fn();
            const select = mount({ multiple: true, onChange, value: [alpha, bravo] });
            await open(select);

            act(() => select.optionLink("A - Alpha").click());

            expect(onChange).toHaveBeenCalledWith([bravo]);
        });

        it("starts a selection when it takes several and has none", async () => {
            const onChange = vi.fn();
            const select = mount({ multiple: true, onChange });
            await open(select);

            act(() => select.optionLink("C - Charlie").click());

            expect(onChange).toHaveBeenCalledWith([charlie]);
        });

        it("clears its selection from the None row at the top, and closes the menu", async () => {
            const onChange = vi.fn();
            const select = mount({ onChange, value: bravo });
            await open(select);

            const clear = select.menu().querySelector<HTMLElement>(".f-field-select__options > :first-child")!;
            expect(clear.textContent).toBe("None");

            act(() => clear.click());

            expect(onChange).toHaveBeenCalledWith({ value: "", description: "" });
            expect(select.findMenu()).toBeNull();
        });

        it("offers no None row while nothing is chosen, or when it takes several", async () => {
            const empty = mount();
            await open(empty);
            expect(empty.menu().querySelector(".f-field-select__dropdown-item--clear")).toBeNull();

            const several = mount({ multiple: true, value: [alpha] });
            await open(several);
            expect(several.menu().querySelector(".f-field-select__dropdown-item--clear")).toBeNull();
        });

        it("can be chosen from with nobody listening", async () => {
            const select = mount();
            await open(select);

            expect(() => act(() => select.optionLink("A - Alpha").click())).not.toThrow();
        });
    });

    describe("searching", () => {
        const searchBox = (select: ReturnType<typeof mount>): HTMLInputElement => select.menu().querySelector<HTMLInputElement>(".f-field-select__search input")!;

        it("offers no search box unless asked to, however long the list", async () => {
            const select = mount({ options: longOptions });
            await open(select);

            expect(select.menu().querySelector(".f-field-select__search")).toBeNull();
        });

        /** Twenty options or fewer are read at a glance. */
        it("offers none on a short list, and one once the list holds more than twenty", async () => {
            const short = mount({ options: [...options, ...fillers.slice(0, 17)], searchable: true });
            await open(short);
            expect(short.menu().querySelector(".f-field-select__search")).toBeNull();

            const long = mount({ options: longOptions, searchable: true });
            await open(long);
            expect(long.menu().querySelector(".f-field-select__search")).not.toBeNull();
        });

        it("narrows the options to those whose value or description hold what was typed, in any case", async () => {
            const select = mount({ options: longOptions, searchable: true });
            await open(select);

            type(searchBox(select), "brav");
            expect(select.optionTexts()).toEqual(["B - Bravo"]);

            type(searchBox(select), "c");
            expect(select.optionTexts()).toEqual(["C - Charlie"]);
        });

        it("hides the None row while a search narrows the list", async () => {
            const select = mount({ options: longOptions, searchable: true, value: bravo });
            await open(select);
            expect(select.menu().querySelector(".f-field-select__dropdown-item--clear")).not.toBeNull();

            type(searchBox(select), "brav");

            expect(select.menu().querySelector(".f-field-select__dropdown-item--clear")).toBeNull();
        });

        it("says so when nothing matches", async () => {
            const select = mount({ options: longOptions, searchable: true });
            await open(select);

            type(searchBox(select), "zzz");

            expect(select.menu().textContent).toContain("No results found");
        });

        it("starts again from the whole list when the menu is closed by clicking away and opened again", async () => {
            const select = mount({ options: longOptions, searchable: true });
            await open(select);
            type(searchBox(select), "brav");

            act(() => document.body.click());
            act(() => select.toggle().click());

            expect(select.optionTexts()).toHaveLength(longOptions.length);
        });

        it("starts again from the whole list after an option is chosen", async () => {
            const select = mount({ options: longOptions, searchable: true });
            await open(select);
            type(searchBox(select), "brav");

            act(() => select.optionLink("B - Bravo").click());
            act(() => select.toggle().click());

            expect(select.optionTexts()).toHaveLength(longOptions.length);
        });

        it("puts the cursor in the search box when the menu opens", async () => {
            const select = mount({ id: "make", options: longOptions, searchable: true });
            await open(select);

            await waitFor(() => document.activeElement === searchBox(select), "The search box never took the cursor.");
        });
    });

    describe("on a phone", () => {
        beforeEach(() => {
            vi.stubGlobal("matchMedia", (query: string) => fakeMediaQueryList(query, true));
        });

        it("fills the screen, headed by its title and a close button, with no popper", async () => {
            const select = mount({ menuTitle: "Light" });
            await open(select);

            expect(select.menu().classList.contains("f-field-select__dropdown-menu--sheet")).toBe(true);
            expect(select.menu().getAttribute("role")).toBe("dialog");
            expect(select.menu().querySelector(".f-field-select__sheet-title")!.textContent).toBe("Light");
            expect(select.menu().querySelector(".btn-close")).not.toBeNull();
            expect(popper.createPopper).not.toHaveBeenCalled();
        });

        it("closes from its X, handing the cursor back to its box", async () => {
            const select = mount({ menuTitle: "Light" });
            await open(select);

            act(() => select.menu().querySelector<HTMLElement>(".btn-close")!.click());

            expect(select.findMenu()).toBeNull();
            expect(document.activeElement).toBe(select.toggle());
        });

        it("takes the cursor itself rather than into its search, which would raise the keyboard over the list", async () => {
            const select = mount({ options: longOptions, searchable: true });
            await open(select);

            expect(document.activeElement).toBe(select.menu());
        });
    });

    describe("a long list", () => {
        // long enough to offer a search box
        const many = Array.from({ length: 25 }, (_, index) => ({ value: `V${index}`, description: `Value ${index}` }));

        it("shows only as many options as it is allowed to, and says how many there are", async () => {
            const select = mount({ maxVisibleItems: 2, options: many });
            await open(select);

            expect(select.optionTexts()).toEqual(["V0 - Value 0", "V1 - Value 1"]);
            expect(select.menu().textContent).toContain("Showing 2 of 25");
        });

        it("says nothing of the rest when all of them show", async () => {
            const select = mount({ options: many });
            await open(select);

            expect(select.menu().textContent).not.toContain("Showing");
        });

        it("shows every option that matches a search, up to the limit", async () => {
            const select = mount({ maxVisibleItems: 2, options: many, searchable: true });
            await open(select);

            type(select.menu().querySelector<HTMLInputElement>(".f-field-select__search input")!, "value");

            expect(select.optionTexts()).toHaveLength(2);
            expect(select.menu().textContent).toContain("Showing 2 of 25");
        });
    });

    describe("dictation", () => {
        const weather: Array<IOptionValue> = [
            { value: "01", description: "CLEAR (NO ADVERSE CONDITION)" },
            { value: "02", description: "RAIN" },
            { value: "03", description: "CLOUDY" },
            { value: "20", description: "FRONT TO REAR" },
            { value: "21", description: "FRONT TO SIDE, SAME DIRECTION" },
            { value: "22", description: "FRONT TO SIDE, OPPOSITE DIRECTION" }
        ];

        const root = (select: ReturnType<typeof mount>) => select.container.querySelector(".f-field-select")!;

        it("chooses the option whose code or description was spoken, whatever its case or punctuation", async () => {
            const onChange = vi.fn();
            const select = mount({ id: "weather", options: weather, onChange });

            expect(await send(root(select), "Rain.")).toBe(true);
            expect(onChange).toHaveBeenLastCalledWith(weather[1]);

            await send(root(select), "front-to-rear");
            expect(onChange).toHaveBeenLastCalledWith(weather[3]);

            await send(root(select), "03");
            expect(onChange).toHaveBeenLastCalledWith(weather[2]);
        });

        it("chooses a numbered code by its value, however it was said", async () => {
            const onChange = vi.fn();
            const select = mount({ id: "weather", options: weather, onChange });

            await send(root(select), "1");
            expect(onChange).toHaveBeenLastCalledWith(weather[0]);

            await send(root(select), "two");
            expect(onChange).toHaveBeenLastCalledWith(weather[1]);

            await send(root(select), "twenty");
            expect(onChange).toHaveBeenLastCalledWith(weather[3]);
        });

        it("chooses the only option whose description holds every word spoken", async () => {
            const onChange = vi.fn();
            const select = mount({ id: "weather", options: weather, onChange });

            await send(root(select), "clear");

            expect(onChange).toHaveBeenLastCalledWith(weather[0]);
        });

        /** The search box shows what was said, however short the list. */
        it("opens its list searched for what was said, when no one option is meant", async () => {
            const onChange = vi.fn();
            const select = mount({ id: "weather", options: weather, searchable: true, onChange });

            expect(await send(root(select), "front to side")).toBe(true);
            await settle();

            expect(onChange).not.toHaveBeenCalled();
            expect(select.menu().classList).toContain("show");
            expect(select.menu().querySelector<HTMLInputElement>(".f-field-select__search input")!.value).toBe("front to side");
            expect(select.optionTexts()).toEqual(["21 - FRONT TO SIDE, SAME DIRECTION", "22 - FRONT TO SIDE, OPPOSITE DIRECTION"]);
        });

        it("chooses an option a list repeats", async () => {
            const onChange = vi.fn();
            const select = mount({ id: "letter", options: [alpha, alpha, bravo], onChange });

            await send(root(select), "alpha");

            expect(onChange).toHaveBeenLastCalledWith(alpha);
        });

        it("loads its list to match against, and refuses what was spoken when it cannot", async () => {
            const onChange = vi.fn();
            const loaded = mount({ id: "letter", options: async () => options, onChange });
            const failing = mount({ id: "broken", options: () => Promise.reject(new Error("offline")), onChange });

            expect(await send(root(loaded), "bravo")).toBe(true);
            expect(onChange).toHaveBeenLastCalledWith(bravo);
            expect(await send(root(failing), "bravo")).toBe(false);
        });

        it("refuses a name said with nothing after it, rather than opening its list on nothing", async () => {
            const onChange = vi.fn();
            const select = mount({ id: "letter", searchable: true, onChange });

            expect(await send(root(select), "")).toBe(false);
            expect(onChange).not.toHaveBeenCalled();
            expect(select.findMenu()).toBeNull();
        });

        it("clears itself when sent nothing", async () => {
            const onChange = vi.fn();
            const select = mount({ id: "letter", value: alpha, onChange });

            await send(root(select));

            expect(onChange).toHaveBeenLastCalledWith({ value: "", description: "" });
        });

        it("is marked on its wrapper, and its search box is not marked of its own", () => {
            const select = mount({ id: "letter", searchable: true });

            expect(Array.from(select.container.querySelectorAll("[data-dictation-target]"))).toEqual([root(select)]);
            expect(root(select).getAttribute("data-dictation-target")).toBe("letter");
        });
    });
});
