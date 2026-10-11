// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IExternalContent } from "@forms/core";

import { ExternalEditorSurface } from "../../src/components/external-editor/external-editor-surface";
import { IExternalEditor, IExternalEditorSession } from "../../src/services/external-editor";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const drawing: IExternalContent = { image: "data:image/svg+xml,<svg/>", vendor: "easy-street-draw" };

const mounted: Array<() => void> = [];

afterEach(() => {
    mounted.splice(0).forEach(unmount => unmount());
});

/** Mounts the surface over an editor whose mount resolves when the test says. */
function mount() {
    const session: IExternalEditorSession = { dispose: vi.fn(), save: vi.fn(async () => drawing) };
    let finishMount: () => void = () => {};
    const editor: IExternalEditor = {
        kind: "diagram",
        title: "Easy Street Draw",
        vendor: "easy-street-draw",
        mount: vi.fn(() => new Promise<IExternalEditorSession>(resolve => { finishMount = () => resolve(session); }))
    };
    const onReady = vi.fn();

    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    const unmount = () => { act(() => root.unmount()); container.remove(); };

    act(() => root.render(createElement(ExternalEditorSurface, { current: drawing, editor, onReady })));
    mounted.push(unmount);

    return {
        container,
        editor,
        onReady,
        session,
        finish: async () => act(async () => finishMount()),
        unmount: () => { mounted.splice(mounted.indexOf(unmount), 1); unmount(); }
    };
}

describe("ExternalEditorSurface", () => {
    it("mounts the editor into its element, opening what the field holds", () => {
        const { container, editor } = mount();

        expect(editor.mount).toHaveBeenCalledWith(container.querySelector(".f-external-editor"), drawing);
    });

    it("says when the editor is ready to save", async () => {
        const { finish, onReady, session } = mount();

        await finish();

        expect(onReady).toHaveBeenCalledWith(session);
    });

    it("disposes the editor as the modal closes", async () => {
        const { finish, session, unmount } = mount();
        await finish();

        unmount();

        expect(session.dispose).toHaveBeenCalledTimes(1);
    });

    /** Cancelled while the vendor was still loading. */
    it("disposes an editor that finishes mounting after the modal has closed, never calling it ready", async () => {
        const { finish, onReady, session, unmount } = mount();

        unmount();
        await finish();

        expect(session.dispose).toHaveBeenCalledTimes(1);
        expect(onReady).not.toHaveBeenCalled();
    });
});
