import { createController, IController, Controller } from "./controller";
import { RegisterController } from "./controller-registry";

import { IExternalContent } from "../models/field";

/** An editor the host has: what it makes, and the product it is. */
export interface IExternalEditorInfo {
    /** What the editor makes, such as "diagram"; an external field asks for editors of its own kind. */
    readonly kind: string;
    /** The product's name, as the picker shows it. */
    readonly title: string;
    /** Identifies the product; content it made opens only in it again. */
    readonly vendor: string;
}

/** What the host is asked to open: the kind of editor, and what the field holds now. */
export interface IExternalEditRequest {
    /** What the field holds now, for the editor to open; undefined for an empty field. */
    readonly current?: IExternalContent;
    /** The kind of editor to open. */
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

/** No editors: one list, so clearing the opener twice is not a change. */
const noEditors: ReadonlyArray<IExternalEditorInfo> = [];

/** What the external editor controller holds. */
interface IExternalEditorControllerState {
    /** The editors behind the opener; none without one. */
    readonly editors: ReadonlyArray<IExternalEditorInfo>;
    /** The host's opener, or undefined when it has none. */
    readonly open?: OpenExternalEditor;
}

/** Holds the host's opener for external fields, and which editors it has. */
@RegisterController(IExternalEditorController)
export class ExternalEditorController extends Controller<IExternalEditorControllerState> implements IExternalEditorController {
    protected readonly initialState: IExternalEditorControllerState = { editors: noEditors };

    get editors(): ReadonlyArray<IExternalEditorInfo> {
        return this.current.editors;
    }

    canEdit(kind: string, vendor?: string): boolean {
        return !!this.current.open && this.current.editors.some(editor => editor.kind === kind && (!vendor || editor.vendor === vendor));
    }

    async edit(request: IExternalEditRequest): Promise<IExternalContent | undefined> {
        const { open } = this.current;

        return open && this.canEdit(request.kind, request.current?.vendor) ? open(request) : undefined;
    }

    /** Holds only the host's editors. */
    reset(): void {
    }

    // set after the form first renders, so the fields learn they can open now
    setOpener(open: OpenExternalEditor | undefined, editors: ReadonlyArray<IExternalEditorInfo> = noEditors): void {
        this.setState({ open, editors: open ? editors : noEditors });
    }
}
