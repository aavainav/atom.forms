import { createController, IController, Controller } from "./controller";
import { RegisterController } from "./controller-registry";

import { PersonalInformationKind } from "../models/field-definition";
import { PrintLayout } from "../models/print-copy";

/** Names the print controller. */
export const IPrintController = createController<IPrintController>("print");

/** Describes the print in progress: the copy, and how the page collection renders it. */
export interface IPrintState {
    /** The id of the copy being printed. */
    readonly copyId: string;
    /** The name of the copy being printed, such as "Court copy". */
    readonly copyName: string;
    /** How the pages being printed are arranged. */
    readonly layout: PrintLayout;
    /** The names of the page definitions to render, in print order; every page is rendered when undefined. */
    readonly pageNames?: ReadonlyArray<string>;
    /** When the print began, which every page of it carries. */
    readonly printedAt: Date;
    /** The kinds of personal information blacked out on the copy being printed; empty when nothing is. */
    readonly redacts: ReadonlyArray<PersonalInformationKind>;
    /** The factor the printed pages are scaled by so they fit the sheet; they print at their natural size when undefined. */
    readonly scale?: number;
}

/** Puts a form into its print layout, relaying the printing package's choice of copy, pages and arrangement. */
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
