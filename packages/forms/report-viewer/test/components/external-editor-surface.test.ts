// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IExternalContent } from "@forms/core";

import { ExternalEditorSurface } from "../../src/components/external-editor/external-editor-surface";
import { IExternalEditor, IExternalEditorSession } from "../../src/services/external-editor";

const drawing: IExternalContent = { image: "data:image/svg+xml,<svg/>", vendor: "easy-street-draw" };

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

    const { container, unmount } = mountElement(createElement(ExternalEditorSurface, { current: drawing, editor, onReady }));

    return {
        container,
        editor,
        onReady,
        session,
        finish: async () => act(async () => finishMount()),
        unmount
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
