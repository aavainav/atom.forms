import { createService, Singleton } from "@shrub/core";
import { IExternalContent, IExternalEditorInfo, IExternalEditRequest } from "@forms/core";

import { IModalService } from "./modal";
import { INotificationService } from "./notification";
import { EditorPicker } from "../components/external-editor/editor-picker";
import { ExternalEditorSurface } from "../components/external-editor/external-editor-surface";

export const IExternalEditorService = createService<IExternalEditorService>("forms-report-viewer-external-editor-service");

/** A third-party editor the host offers, as the report viewer opens it. */
export interface IExternalEditor extends IExternalEditorInfo {
    /** Mounts the editor into the element, opening what the field holds. */
    mount(container: HTMLElement, current?: IExternalContent): Promise<IExternalEditorSession>;
}

/** An editor while it is open. */
export interface IExternalEditorSession {
    /** Tears the editor down, saved or not. */
    dispose(): void;
    /** Exports what was drawn: the picture, and the vendor's own document. */
    save(): Promise<IExternalContent>;
}

/** Defines the service holding the host's third-party editors, and opening one for a field. */
export interface IExternalEditorService {
    /** The editors the host registered, in the order it registered them. */
    readonly editors: ReadonlyArray<IExternalEditor>;

    /** Opens an editor for the request: the vendor that made what's there, or the one picked when more than one could start it. */
    open(request: IExternalEditRequest): Promise<IExternalContent | undefined>;
    /** Registers an editor; one already registered for the same kind and vendor is replaced. */
    registerEditor(editor: IExternalEditor): void;
}

@Singleton
export class ExternalEditorService implements IExternalEditorService {
    private _editors: ReadonlyArray<IExternalEditor> = [];

    constructor(
        @IModalService private readonly modalService: IModalService,
        @INotificationService private readonly notificationService: INotificationService) {
    }

    get editors(): ReadonlyArray<IExternalEditor> {
        return this._editors;
    }

    async open(request: IExternalEditRequest): Promise<IExternalContent | undefined> {
        const editor = await this.chooseEditor(request);
        return editor && this.showEditor(editor, request);
    }

    registerEditor(editor: IExternalEditor): void {
        this._editors = [...this._editors.filter(entry => entry.kind !== editor.kind || entry.vendor !== editor.vendor), editor];
    }

    /** The vendor that made what's there; otherwise the only one, or the one picked. */
    private chooseEditor({ current, kind }: IExternalEditRequest): Promise<IExternalEditor | undefined> {
        const candidates = this._editors.filter(editor => editor.kind === kind && (!current || editor.vendor === current.vendor));

        if (candidates.length < 2) {
            return Promise.resolve(candidates[0]);
        }

        // the actions are fixed as the modal opens, so the pick is read from here
        let picked = candidates[0];

        return new Promise(resolve => this.modalService.showModal({
            title: "Draw with",
            content: EditorPicker,
            contentProps: { editors: candidates, selected: picked, onChange: (editor: IExternalEditor) => { picked = editor; } },
            actions: [
                { title: "Cancel", invoke: async () => { resolve(undefined); return { result: true }; } },
                { title: "Open", primary: true, invoke: async () => { resolve(picked); return { result: true }; } }
            ],
            close: { invoke: async () => { resolve(undefined); return { result: true }; } },
            persistent: true
        }));
    }

    /** Opens the editor full screen; Done saves, and closing either way disposes it. */
    private showEditor(editor: IExternalEditor, { current, title }: IExternalEditRequest): Promise<IExternalContent | undefined> {
        // mounting is async, so Done does nothing until the editor is ready
        let session: IExternalEditorSession | undefined;

        return new Promise(resolve => this.modalService.showModal({
            title: `${title} · ${editor.title}`,
            content: ExternalEditorSurface,
            contentProps: { current, editor, onReady: (ready: IExternalEditorSession) => { session = ready; } },
            actions: [
                { title: "Cancel", invoke: async () => { resolve(undefined); return { result: true }; } },
                {
                    title: "Done",
                    primary: true,
                    invoke: async () => {
                        if (!session) {
                            return { result: false };
                        }

                        try {
                            resolve(await session.save());
                            return { result: true };
                        } catch {
                            // left open, so what was drawn is not lost
                            this.notificationService.showNotification({ type: "danger", message: `${editor.title} could not save the drawing.` });
                            return { result: false };
                        }
                    }
                }
            ],
            close: { invoke: async () => { resolve(undefined); return { result: true }; } },
            fullscreen: true,
            persistent: true
        }));
    }
}
