// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";

import { EditorPicker } from "../../src/components/external-editor/editor-picker";
import { IExternalEditor } from "../../src/services/external-editor";

const editorOf = (vendor: string, title: string): IExternalEditor => ({ kind: "diagram", title, vendor, mount: vi.fn() });
const easyStreetDraw = editorOf("easy-street-draw", "Easy Street Draw");
const crashDesigner = editorOf("crash-designer", "Crash Designer");

function mount() {
    const onChange = vi.fn();
    const { container } = mountElement(createElement(EditorPicker, { editors: [easyStreetDraw, crashDesigner], selected: easyStreetDraw, onChange }));

    return {
        container,
        onChange,
        active: () => container.querySelector(".active")?.textContent,
        item: (vendor: string) => container.querySelector<HTMLElement>(`#external-editor-${vendor}`)!
    };
}

describe("EditorPicker", () => {
    it("lists the editors, in order, with the one selected active", () => {
        const { active, container } = mount();

        expect(Array.from(container.querySelectorAll(".list-group-item")).map(item => item.textContent)).toEqual(["Easy Street Draw", "Crash Designer"]);
        expect(active()).toBe("Easy Street Draw");
    });

    it("hands back the editor picked, and shows it picked", () => {
        const { active, item, onChange } = mount();

        act(() => item("crash-designer").click());

        expect(onChange).toHaveBeenCalledWith(crashDesigner);
        expect(active()).toBe("Crash Designer");
    });
});
