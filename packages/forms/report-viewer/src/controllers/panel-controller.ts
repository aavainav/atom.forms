import { IControllerManager, ISnapshotController, Controller, RegisterController } from "@forms/core";

/** The side panels the report viewer offers; at most one is open. */
export type PanelId = "audit" | "details" | "dictation" | "presets" | "review" | "validation" | "violations";

declare module "@forms/core" {
    interface IControllerSnapshotMap {
        /** The panel open. */
        "panel": PanelId;
    }
}

/** Holds which of the report viewer's panels is open for the form. */
export interface IPanelController extends ISnapshotController<"panel"> {
    /** The panel open, or nothing. */
    readonly open: PanelId | undefined;

    /** Closes the panel open. */
    close(): void;
    /** Opens the panel, in place of any open. */
    show(id: PanelId): void;
    /** Opens the panel, or closes it if it is the one open. */
    toggle(id: PanelId): void;
}

/** Gets the panel controller, which core's manager has no accessor for. */
export function getPanelController(controllers: IControllerManager): IPanelController {
    return controllers.getController<IPanelController>(PanelController.key);
}

@RegisterController("panel")
export class PanelController extends Controller implements IPanelController {
    private _open?: PanelId;

    get open(): PanelId | undefined {
        return this._open;
    }

    public close(): void {
        this.set(undefined);
    }

    public restore(id: PanelId): void {
        this.set(id);
    }

    public show(id: PanelId): void {
        this.set(id);
    }

    // the validation panel's issues are found again by validating, so it is not kept
    public snapshot(): PanelId | undefined {
        return this._open === "validation" ? undefined : this._open;
    }

    public toggle(id: PanelId): void {
        this.set(this._open === id ? undefined : id);
    }

    private set(id: PanelId | undefined): void {
        if (id !== this._open) {
            this._open = id;
            this.emitChanged();
        }
    }
}
