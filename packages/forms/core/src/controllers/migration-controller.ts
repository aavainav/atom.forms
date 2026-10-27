import { createController, IController, Controller } from "./controller";
import { RegisterController } from "./controller-registry";

import { IFieldLocation } from "../models/field-locator";
import { IFormMigration, IMigrationResult } from "../models/form-migration";

/** Defines the controller that holds how the open report was brought up to the form's edition, and follows its fields there. */
export interface IMigrationController extends IController {
    /** What changed on the way, a line per change; empty when the report was already on this edition. */
    readonly changes: ReadonlyArray<string>;
    /** The edition the report was saved on; undefined until a report is loaded, or when it named none. */
    readonly from: string | undefined;
    /** Whether any step ran: the report was saved on an earlier edition than the form's. */
    readonly isMigrated: boolean;

    /** Takes what the form ran when the report was opened, reporting each step for the audit; a result with no steps clears what was held, and the same result handed again is ignored. */
    load(result: IMigrationResult): void;
    /** Follows a field through the steps that ran; undefined once a step dropped it. */
    relocate(location: IFieldLocation): IFieldLocation | undefined;
}

/** Names the migration controller. */
export const IMigrationController = createController<IMigrationController>("migration");

/** What the migration controller holds. */
interface IMigrationControllerState {
    /** The result the form was loaded with, or undefined before one is. */
    readonly result?: IMigrationResult;
}

/** Holds the steps the form ran to bring the open report forward, so what points at fields can follow them and the officer can be told. */
@RegisterController(IMigrationController)
export class MigrationController extends Controller<IMigrationControllerState> implements IMigrationController {
    protected readonly initialState: IMigrationControllerState = {};

    get changes(): ReadonlyArray<string> {
        return this.steps.flatMap(step => step.changes);
    }

    get from(): string | undefined {
        return this.current.result?.from;
    }

    get isMigrated(): boolean {
        return this.steps.length > 0;
    }

    public load(result: IMigrationResult): void {
        // handed the same result again, as a host's effect set up twice hands it, there is nothing new to report
        if (result === this.current.result) {
            return;
        }

        this.setState({ result });
        result.steps.forEach(step => this.emitActivity({ kind: "report-migrated", from: step.from, to: step.to }));
    }

    public relocate(location: IFieldLocation): IFieldLocation | undefined {
        return this.steps.reduce<IFieldLocation | undefined>((current, step) => current && step.relocate(current), location);
    }

    /** The next report's result is handed to load as it opens. */
    public reset(): void {
    }

    /** The steps the form ran, none before a result is loaded. */
    private get steps(): ReadonlyArray<IFormMigration> {
        return this.current.result?.steps ?? [];
    }
}
