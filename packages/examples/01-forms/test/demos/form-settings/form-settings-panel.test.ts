import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IFormIdentity } from "@forms/core";

import FormSettingsPanel, { ISettingsCall, IShownSetting } from "../../../src/demos/form-settings/form-settings-panel";

const citation: Required<IFormIdentity> = { name: "Demo Citation", version: "1.0" };
const warning: Required<IFormIdentity> = { name: "Demo Warning", version: "1.0" };

interface IMountOptions {
    readonly calls?: ReadonlyArray<ISettingsCall>;
    readonly settings?: ReadonlyArray<IShownSetting> | undefined;
}

/** Mounts the panel over the citation, with every callback a spy; the citation's one setting unless told otherwise, undefined included. */
function mount(options: IMountOptions = {}) {
    const props = {
        calls: options.calls ?? [],
        forms: [citation, warning],
        identity: citation,
        settings: "settings" in options ? options.settings : [{ isDefault: true, key: "lockAdditionalPages", value: true }],
        onClear: vi.fn(),
        onFormChange: vi.fn(),
        onSettingChange: vi.fn(),
        onStartOver: vi.fn()
    };
    const { container } = mountElement(createElement(FormSettingsPanel, props));

    return { container, props };
}

describe("FormSettingsPanel", () => {
    it("draws a switch for each setting, named in words, at where it stands and whether that's the default", () => {
        const { container } = mount({ settings: [{ isDefault: true, key: "lockAdditionalPages", value: true }, { isDefault: false, key: "showsMore", value: false }] });
        const lock = container.querySelector<HTMLInputElement>("#form-settings-lockAdditionalPages")!;
        const more = container.querySelector<HTMLInputElement>("#form-settings-showsMore")!;

        expect(lock.checked).toBe(true);
        expect(lock.labels![0].textContent).toBe("Lock additional pagesdefault");
        expect(more.checked).toBe(false);
        expect(more.labels![0].textContent).toBe("Shows morechanged");
    });

    it("says which setting was switched, and to what", () => {
        const { container, props } = mount();

        act(() => container.querySelector<HTMLInputElement>("#form-settings-lockAdditionalPages")!.click());

        expect(props.onSettingChange).toHaveBeenCalledWith("lockAdditionalPages", false);
    });

    it("says so for a form with no settings, and while a form's are loading", () => {
        expect(mount({ settings: [] }).container.querySelector("#form-settings-switches")!.textContent).toBe("This form has no settings yet.");
        expect(mount({ settings: undefined }).container.querySelector("#form-settings-switches")!.textContent).toBe("Loading...");
    });

    it("says which form was chosen", () => {
        const { container, props } = mount();
        const select = container.querySelector<HTMLSelectElement>("#form-settings-form")!;

        act(() => {
            select.value = "Demo Warning";
            select.dispatchEvent(new Event("change", { bubbles: true }));
        });

        expect(props.onFormChange).toHaveBeenCalledWith(warning);
    });

    it("starts over, and clears the calls, when asked", () => {
        const { container, props } = mount({ calls: [{ answered: "{}", at: 0, form: "Demo Citation", id: 0, type: "citation" }] });

        act(() => container.querySelector<HTMLButtonElement>("#form-settings-start-over")!.click());
        act(() => container.querySelector<HTMLButtonElement>("#form-settings-clear")!.click());

        expect(props.onStartOver).toHaveBeenCalledOnce();
        expect(props.onClear).toHaveBeenCalledOnce();
    });

    it("lists each time the host was asked: the form, its type and what the host answered", () => {
        const { container } = mount({ calls: [{ answered: "{\"lockAdditionalPages\":false}", at: 0, form: "Demo Citation", id: 1, type: "citation" }] });
        const listed = container.querySelector("#form-settings-calls")!;

        expect(listed.textContent).toContain("Demo Citation (citation)");
        expect(listed.querySelector("code")!.textContent).toBe("{\"lockAdditionalPages\":false}");
    });

    it("says none yet before the host was asked, with nothing to clear", () => {
        const { container } = mount();

        expect(container.querySelector("#form-settings-calls")!.textContent).toBe("None yet.");
        expect(container.querySelector<HTMLButtonElement>("#form-settings-clear")!.disabled).toBe(true);
    });
});
