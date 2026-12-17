import { createController, IController, Controller, RegisterController } from "@forms/core";

/** Writes the report to the host; resolves once it is kept. */
export type WriteReport = () => Promise<void>;

/** Holds whether the report is being written to the host, so one write runs at a time. */
export interface ISaveController extends IController {
    /** Whether a write is under way. */
    readonly isSaving: boolean;

    /** Runs the write, or hands back the one already under way. */
    run(write: WriteReport): Promise<void>;
}

/** Names the save controller. */
export const ISaveController = createController<ISaveController>("save");

/** What the save controller holds. */
interface ISaveControllerState {
    /** Whether a write is under way. */
    readonly isSaving: boolean;
}

/** Runs the report's writes one at a time, and says while one is under way. */
@RegisterController(ISaveController)
export class SaveController extends Controller<ISaveControllerState> implements ISaveController {
    protected readonly initialState: ISaveControllerState = { isSaving: false };

    /** The write under way, which a second caller shares. */
    private writing?: Promise<void>;

    get isSaving(): boolean {
        return this.current.isSaving;
    }

    public run(write: WriteReport): Promise<void> {
        this.writing ??= this.write(write);
        return this.writing;
    }

    public dispose(): void {
        this.writing = undefined;
        super.dispose();
    }

    /** Nothing of the report: a save is never under way when another report comes in. */
    public reset(): void {
    }

    /** Runs the write, saying it is under way until it settles, however it does. */
    private async write(write: WriteReport): Promise<void> {
        this.setState({ isSaving: true });

        try {
            await write();
        }
        finally {
            this.writing = undefined;
            this.setState({ isSaving: false });
        }
    }
}
