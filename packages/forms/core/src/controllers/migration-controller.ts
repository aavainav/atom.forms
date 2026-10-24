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

/** Holds the steps the form ran to bring the open report forward, so what points at fields can follow them and the officer can be told. */
@RegisterController(IMigrationController)
export class MigrationController extends Controller implements IMigrationController {
    protected readonly initialState = {};

    private applied: ReadonlyArray<IFormMigration> = [];
    private _from?: string;
    private loaded?: IMigrationResult;

    get changes(): ReadonlyArray<string> {
        return this.applied.flatMap(step => step.changes);
    }

    get from(): string | undefined {
        return this._from;
    }

    get isMigrated(): boolean {
        return this.applied.length > 0;
    }

    public load(result: IMigrationResult): void {
        // handed the same result again, as a host's effect set up twice hands it, there is nothing new to report
        if (result === this.loaded) {
            return;
        }

        const { from, steps } = result;

        this.loaded = result;
        this.applied = steps;
        this._from = from;
        steps.forEach(step => this.emitActivity({ kind: "report-migrated", from: step.from, to: step.to }));
        this.emitChanged();
    }

    public relocate(location: IFieldLocation): IFieldLocation | undefined {
        return this.applied.reduce<IFieldLocation | undefined>((current, step) => current && step.relocate(current), location);
    }

    public dispose(): void {
        this.applied = [];
        this._from = undefined;
        this.loaded = undefined;
    }
}
