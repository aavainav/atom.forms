// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EditorPicker } from "../../src/components/external-editor/editor-picker";
import { IExternalEditor } from "../../src/services/external-editor";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const editorOf = (vendor: string, title: string): IExternalEditor => ({ kind: "diagram", title, vendor, mount: vi.fn() });
const easyStreetDraw = editorOf("easy-street-draw", "Easy Street Draw");
const crashDesigner = editorOf("crash-designer", "Crash Designer");

const mounted: Array<() => void> = [];

afterEach(() => {
    mounted.splice(0).forEach(unmount => unmount());
});

function mount() {
    const onChange = vi.fn();
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);

    act(() => root.render(createElement(EditorPicker, { editors: [easyStreetDraw, crashDesigner], selected: easyStreetDraw, onChange })));
    mounted.push(() => { act(() => root.unmount()); container.remove(); });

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
