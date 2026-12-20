import { createController, IController, Controller, RegisterController } from "@forms/core";

/** What the host's assistant made of a report it read. */
export interface ICrossCheckRun {
    /** How many suggestions it made, never what they say. */
    readonly suggestionCount: number;
}

declare module "@forms/core" {
    interface IControllerActivityMap {
        /** The host's assistant read the report. */
        "cross-check-run": ICrossCheckRun;
    }
}

/** Where the assistant's reading stands: not started, under way, done, or failed. */
export type CrossCheckStatus = "idle" | "checking" | "done" | "failed";

/** Holds where the assistant's reading of the report stands; the suggestions themselves are review comments. */
export interface IAssistantController extends IController {
    /** Where the reading stands. */
    readonly status: CrossCheckStatus;
    /** How many suggestions the last reading made. */
    readonly suggestionCount: number;

    /** Starts a reading. */
    begin(): void;
    /** Says the reading is done, and how many suggestions it made. */
    complete(suggestionCount: number): void;
    /** Says the reading couldn't be made. */
    fail(): void;
}

/** Names the assistant controller. */
export const IAssistantController = createController<IAssistantController>("assistant");

/** What the assistant controller holds. */
interface IAssistantControllerState {
    /** Where the reading stands. */
    readonly status: CrossCheckStatus;
    /** How many suggestions the last reading made. */
    readonly suggestionCount: number;
}

@RegisterController(IAssistantController)
export class AssistantController extends Controller<IAssistantControllerState> implements IAssistantController {
    protected readonly initialState: IAssistantControllerState = { status: "idle", suggestionCount: 0 };

    get status(): CrossCheckStatus {
        return this.current.status;
    }

    get suggestionCount(): number {
        return this.current.suggestionCount;
    }

    public begin(): void {
        this.setState({ status: "checking", suggestionCount: 0 });
    }

    public complete(suggestionCount: number): void {
        this.setState({ status: "done", suggestionCount });
        this.emitActivity({ kind: "cross-check-run", suggestionCount });
    }

    public fail(): void {
        this.setState({ status: "failed" });
    }

    /** The reading was of this report, so the next one starts unread. */
    public reset(): void {
        this.setState(this.initialState);
    }
}
