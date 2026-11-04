import { createController, ISnapshotController, Controller, RegisterController } from "@forms/core";

/** The side panels the report viewer offers; at most one is open. */
export type SidePanel = "audit" | "create-report" | "details" | "dictation" | "presets" | "review" | "validation" | "violations";

declare module "@forms/core" {
    interface IControllerSnapshotMap {
        /** The panel open. */
        "panel": SidePanel;
    }
}

/** Holds which of the report viewer's panels is open for the form. */
export interface IPanelController extends ISnapshotController<"panel"> {
    /** The panel open, or nothing. */
    readonly open: SidePanel | undefined;

    /** Closes the panel open. */
    close(): void;
    /** Opens the panel, in place of any open. */
    show(panel: SidePanel): void;
    /** Opens the panel, or closes it if it is the one open. */
    toggle(panel: SidePanel): void;
}

/** Names the panel controller; its key matches its snapshot's, "panel". */
export const IPanelController = createController<IPanelController>("panel");

/** What the panel controller holds. */
interface IPanelControllerState {
    /** The panel open, or undefined when none is. */
    readonly open?: SidePanel;
}

@RegisterController(IPanelController)
export class PanelController extends Controller<IPanelControllerState> implements IPanelController {
    protected readonly initialState: IPanelControllerState = {};

    get open(): SidePanel | undefined {
        return this.current.open;
    }

    public close(): void {
        this.setState({ open: undefined });
    }

    /** The validation panel shows the last report's check, so it closes; any other stays open for the next report. */
    public reset(): void {
        if (this.open === "validation") {
            this.setState({ open: undefined });
        }
    }

    public restore(open: SidePanel): void {
        this.setState({ open });
    }

    public show(panel: SidePanel): void {
        this.setState({ open: panel });
    }

    // the validation panel's issues are found again by validating, so it is not kept
    public snapshot(): SidePanel | undefined {
        return this.open === "validation" ? undefined : this.open;
    }

    public toggle(panel: SidePanel): void {
        this.setState({ open: this.open === panel ? undefined : panel });
    }
}
