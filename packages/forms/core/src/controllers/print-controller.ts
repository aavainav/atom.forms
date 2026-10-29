import { createController, IController, Controller } from "./controller";
import { RegisterController } from "./controller-registry";

/** Names the print controller. */
export const IPrintController = createController<IPrintController>("print");

/** The arrangement the pages being printed are laid out in: beside one another on a sheet, or one beneath the next. */
export type PrintLayout = "side-by-side" | "top-down";

/** Describes what the page collection renders while a print is in progress. */
export interface IPrintState {
    /** How the pages being printed are arranged. */
    readonly layout: PrintLayout;
    /** The names of the page definitions to render, in print order; every page is rendered when undefined. */
    readonly pageNames?: ReadonlyArray<string>;
    /** The factor the printed pages are scaled by so they fit the sheet; they print at their natural size when undefined. */
    readonly scale?: number;
}

/** Puts a form into its print layout, relaying the printing package's choice of pages and arrangement. */
export interface IPrintController extends IController {
    /** The state of the print in progress, or undefined when the form is not being printed. */
    readonly state: IPrintState | undefined;

    /** Puts the form into its print layout. */
    begin(state: IPrintState): void;
    /** Returns the form to its normal layout. */
    end(): void;
}

/** What the print controller holds. */
interface IPrintControllerState {
    /** The print in progress, or undefined when there is none. */
    readonly state?: IPrintState;
}

@RegisterController(IPrintController)
export class PrintController extends Controller<IPrintControllerState> implements IPrintController {
    protected readonly initialState: IPrintControllerState = {};

    get state(): IPrintState | undefined {
        return this.current.state;
    }

    public begin(state: IPrintState): void {
        // kept by reference, since it is useSyncExternalStore's snapshot
        this.setState({ state });
    }

    public end(): void {
        this.setState({ state: undefined });
    }

    /** Nothing of the report: a print is never under way when another report comes in. */
    public reset(): void {
    }
}
