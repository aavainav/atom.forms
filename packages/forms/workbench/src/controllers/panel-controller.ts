import { createController, ISnapshotController, Controller, RegisterController } from "@forms/core";

declare module "@forms/core" {
    interface IControllerSnapshotMap {
        /** The id of the side panel open. */
        "panel": string;
    }
}

/** Holds which of a product's side panels is open, by the id the product names it with; at most one is. */
export interface IPanelController extends ISnapshotController<"panel"> {
    /** The id of the panel open, or nothing. */
    readonly open: string | undefined;

    /** Closes the panel open. */
    close(): void;
    /** Opens the panel, in place of any open. */
    show(panel: string): void;
    /** Opens the panel, or closes it if it is the one open. */
    toggle(panel: string): void;
}

/** Names the panel controller; its key matches its snapshot's, "panel". */
export const IPanelController = createController<IPanelController>("panel");

/** What the panel controller holds. */
interface IPanelControllerState {
    /** The id of the panel open, or undefined when none is. */
    readonly open?: string;
}

@RegisterController(IPanelController)
export class PanelController extends Controller<IPanelControllerState> implements IPanelController {
    protected readonly initialState: IPanelControllerState = {};

    get open(): string | undefined {
        return this.current.open;
    }

    public close(): void {
        this.setState({ open: undefined });
    }

    /** Every panel reads the report it shows, so the one open stays open for the next report. */
    public reset(): void {
    }

    public restore(open: string): void {
        this.setState({ open });
    }

    public show(panel: string): void {
        this.setState({ open: panel });
    }

    public snapshot(): string | undefined {
        return this.open;
    }

    public toggle(panel: string): void {
        this.setState({ open: this.open === panel ? undefined : panel });
    }
}
