import { createController, IControllerManager, ISnapshotController, Controller, RegisterController } from "@forms/core";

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

/** Names the panel controller; its key matches its snapshot's, "panel". */
export const IPanelController = createController<IPanelController>("panel");

/** Gets the panel controller, which core's manager has no accessor for. */
export function getPanelController(controllers: IControllerManager): IPanelController {
    return controllers.getController(IPanelController);
}

/** What the panel controller holds. */
interface IPanelControllerState {
    /** The panel open, or undefined when none is. */
    readonly open?: PanelId;
}

@RegisterController(IPanelController)
export class PanelController extends Controller<IPanelControllerState> implements IPanelController {
    protected readonly initialState: IPanelControllerState = {};

    get open(): PanelId | undefined {
        return this.current.open;
    }

    public close(): void {
        this.setState({ open: undefined });
    }

    public restore(open: PanelId): void {
        this.setState({ open });
    }

    public show(open: PanelId): void {
        this.setState({ open });
    }

    // the validation panel's issues are found again by validating, so it is not kept
    public snapshot(): PanelId | undefined {
        return this.open === "validation" ? undefined : this.open;
    }

    public toggle(id: PanelId): void {
        this.setState({ open: this.open === id ? undefined : id });
    }
}
