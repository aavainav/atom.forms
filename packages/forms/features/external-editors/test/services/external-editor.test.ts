import { describe, expect, it, vi } from "vitest";
import { settle } from "@common/testing";
import { IExternalContent, IExternalEditRequest, IModalOptions } from "@forms/core";

import { ExternalEditorService, IExternalEditor, IExternalEditorSession } from "../../src/services/external-editor";

const drawing: IExternalContent = { image: "data:image/svg+xml,<svg/>", source: "<esd/>", vendor: "easy-street-draw" };

/** An editor that mounts at once, saving the drawing given, or failing to. */
function editorOf(vendor: string, title: string, save: () => Promise<IExternalContent> = async () => ({ ...drawing, vendor })): IExternalEditor & { readonly session: IExternalEditorSession } {
    const session: IExternalEditorSession = { dispose: vi.fn(), save: vi.fn(save) };
    return { kind: "diagram", title, vendor, session, mount: vi.fn(async () => session) };
}

/** Calls a callback the modal handed its content, as the content does, failing if the modal was opened without it. */
function callContent(options: IModalOptions, name: string, value: IExternalEditor | IExternalEditorSession): void {
    const callback = options.contentProps?.[name];
    if (typeof callback !== "function") {
        throw new Error(`The modal was opened without ${name}.`);
    }

    callback(value);
}

/** The service, keeping each modal it opens through the opener it is handed, to act on as the officer would. */
function create() {
    const shown: Array<IModalOptions> = [];
    const service = new ExternalEditorService();

    /** Opens an editor for the request, its modals kept in `shown`. */
    const open = (request: IExternalEditRequest): Promise<IExternalContent | undefined> => service.open(request, options => { shown.push(options); });

    /** Invokes a modal action by its title, answering whether the modal closes. */
    const act = async (index: number, title: string): Promise<boolean> => (await shown[index].actions!.find(action => action.title === title)!.invoke()).result;

    /** Hands the editor modal its mounted session, as the surface does once the vendor is ready. */
    const ready = (index: number, session: IExternalEditorSession): void => callContent(shown[index], "onReady", session);
    /** Picks an editor in the picker modal. */
    const pick = (index: number, editor: IExternalEditor): void => callContent(shown[index], "onChange", editor);

    return { act, open, pick, ready, service, shown };
}

describe("ExternalEditorService", () => {
    it("replaces an editor registered for the same kind and vendor", () => {
        const { service } = create();
        const first = editorOf("easy-street-draw", "Easy Street Draw");
        const second = editorOf("easy-street-draw", "Easy Street Draw 2");

        service.registerEditor(first);
        service.registerEditor(editorOf("crash-designer", "Crash Designer"));
        service.registerEditor(second);

        expect(service.editors.map(editor => editor.title)).toEqual(["Crash Designer", "Easy Street Draw 2"]);
    });

    it("opens nothing when no editor can open the request", async () => {
        const { open, shown } = create();

        await expect(open({ kind: "diagram", title: "Diagram" })).resolves.toBeUndefined();
        expect(shown).toEqual([]);
    });

    it("opens the only editor straight away, full screen, and answers with what it saved", async () => {
        const { act, open, ready, service, shown } = create();
        const editor = editorOf("easy-street-draw", "Easy Street Draw");
        service.registerEditor(editor);

        const opened = open({ kind: "diagram", title: "Diagram" });
        await settle();
        ready(0, editor.session);

        expect(shown).toHaveLength(1);
        expect(shown[0]).toMatchObject({ fullscreen: true, persistent: true, title: "Diagram · Easy Street Draw" });
        await expect(act(0, "Done")).resolves.toBe(true);
        await expect(opened).resolves.toEqual(drawing);
    });

    /** A vendor's own document reopens nowhere else, so there's nothing to ask. */
    it("reopens a drawing in the vendor that made it, without asking", async () => {
        const { open, service, shown } = create();
        service.registerEditor(editorOf("crash-designer", "Crash Designer"));
        service.registerEditor(editorOf("easy-street-draw", "Easy Street Draw"));

        void open({ current: drawing, kind: "diagram", title: "Diagram" });
        await settle();

        expect(shown).toHaveLength(1);
        expect(shown[0].contentProps).toMatchObject({ current: drawing, editor: { vendor: "easy-street-draw" } });
    });

    it("asks which editor to start a new drawing in when more than one could", async () => {
        const { act, open, pick, service, shown } = create();
        const crashDesigner = editorOf("crash-designer", "Crash Designer");
        service.registerEditor(editorOf("easy-street-draw", "Easy Street Draw"));
        service.registerEditor(crashDesigner);

        void open({ kind: "diagram", title: "Diagram" });
        await settle();
        pick(0, crashDesigner);
        await act(0, "Open");
        await settle();

        expect(shown[0]).toMatchObject({ title: "Draw with" });
        expect(shown[1].contentProps).toMatchObject({ editor: { vendor: "crash-designer" } });
    });

    it("opens nothing when the pick is cancelled", async () => {
        const { act, open, service, shown } = create();
        service.registerEditor(editorOf("easy-street-draw", "Easy Street Draw"));
        service.registerEditor(editorOf("crash-designer", "Crash Designer"));

        const opened = open({ kind: "diagram", title: "Diagram" });
        await settle();
        await act(0, "Cancel");

        await expect(opened).resolves.toBeUndefined();
        expect(shown).toHaveLength(1);
    });

    it("answers nothing when the editor is cancelled", async () => {
        const { act, open, service } = create();
        service.registerEditor(editorOf("easy-street-draw", "Easy Street Draw"));

        const opened = open({ kind: "diagram", title: "Diagram" });
        await settle();
        await act(0, "Cancel");

        await expect(opened).resolves.toBeUndefined();
    });

    it("stays open on Done until the editor has mounted", async () => {
        const { act, open, service } = create();
        service.registerEditor(editorOf("easy-street-draw", "Easy Street Draw"));

        void open({ kind: "diagram", title: "Diagram" });
        await settle();

        await expect(act(0, "Done")).resolves.toBe(false);
    });

    /** Closing would throw away what was drawn; a failed action leaves the modal open, saying why. */
    it("fails Done with the reason when the editor cannot save", async () => {
        const { act, open, ready, service } = create();
        const editor = editorOf("easy-street-draw", "Easy Street Draw", async () => { throw new Error("export failed"); });
        service.registerEditor(editor);

        void open({ kind: "diagram", title: "Diagram" });
        await settle();
        ready(0, editor.session);

        await expect(act(0, "Done")).rejects.toThrow("Easy Street Draw could not save the drawing.");
    });
});
