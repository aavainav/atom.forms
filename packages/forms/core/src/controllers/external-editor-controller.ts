import { createController, IController, Controller } from "./controller";
import { RegisterController } from "./controller-registry";

import { IExternalContent } from "../models/field";
import { Mutable } from "../utils/mutable";

/** An editor the host has: what it makes, and the product it is. */
export interface IExternalEditorInfo {
    readonly kind: string;
    readonly title: string;
    readonly vendor: string;
}

/** What the host is asked to open: the kind of editor, and what the field holds now. */
export interface IExternalEditRequest {
    readonly current?: IExternalContent;
    readonly kind: string;
    /** The field's label, for the editor's window. */
    readonly title: string;
}

/** Opens the host's editor; resolves with what it made, or undefined when the user backed out. */
export type OpenExternalEditor = (request: IExternalEditRequest) => Promise<IExternalContent | undefined>;

/** Defines a controller that holds the host's way of opening third-party editors for external fields. */
export interface IExternalEditorController extends IController {
    /** The editors the host has; none until it sets an opener. */
    readonly editors: ReadonlyArray<IExternalEditorInfo>;

    /** Whether an editor of the kind can open; for existing content, only the vendor that made it can. */
    canEdit(kind: string, vendor?: string): boolean;
    /** Asks the host's editor; nothing when it has none. */
    edit(request: IExternalEditRequest): Promise<IExternalContent | undefined>;
    /** Sets the host's opener and the editors behind it; when unset, external fields show their picture only. */
    setOpener(open: OpenExternalEditor | undefined, editors?: ReadonlyArray<IExternalEditorInfo>): void;
}

/** Names the external editor controller. */
export const IExternalEditorController = createController<IExternalEditorController>("external-editor");

/** Holds the host's opener for external fields, and which editors it has. */
@RegisterController(IExternalEditorController)
export class ExternalEditorController extends Controller implements IExternalEditorController {
    protected readonly initialState = {};

    private readonly open?: OpenExternalEditor;
    private _editors: ReadonlyArray<IExternalEditorInfo> = [];

    get editors(): ReadonlyArray<IExternalEditorInfo> {
        return this._editors;
    }

    canEdit(kind: string, vendor?: string): boolean {
        return !!this.open && this._editors.some(editor => editor.kind === kind && (!vendor || editor.vendor === vendor));
    }

    async edit(request: IExternalEditRequest): Promise<IExternalContent | undefined> {
        return this.open && this.canEdit(request.kind, request.current?.vendor) ? this.open(request) : undefined;
    }

    setOpener(open: OpenExternalEditor | undefined, editors: ReadonlyArray<IExternalEditorInfo> = []): void {
        (<Mutable<OpenExternalEditor | undefined>>this.open) = open;
        this._editors = open ? editors : [];
        // the opener is set after the form first renders, so the fields learn they can open now
        this.emitChanged();
    }

    public dispose(): void {
        (<Mutable<OpenExternalEditor | undefined>>this.open) = undefined;
        this._editors = [];
    }
}
