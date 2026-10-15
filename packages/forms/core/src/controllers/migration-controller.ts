import { Controller, ControllerKey, IController } from "./controller";
import { RegisterController } from "./controller-registry";

import { IReportData } from "../mapping/data/report-data";
import { IFieldLocation } from "../models/field-locator";
import { IFormMigration } from "../models/form-migration";

/** Defines the controller that brings a report saved on an earlier edition up to the loaded form's, and follows its fields there. */
export interface IMigrationController extends IController {
    /** What changed on the way, a line per change; empty when the report was already on this edition. */
    readonly changes: ReadonlyArray<string>;
    /** The edition the report was saved on; undefined until a report is migrated. */
    readonly from: string | undefined;

    /** Runs the loaded form's steps from the report's edition to the form's, remembering them; a report already on it, or naming none, comes back as it was. */
    migrate(data: IReportData): Promise<IReportData>;
    /** Follows a field through the steps that ran; undefined once a step dropped it. */
    relocate(location: IFieldLocation): IFieldLocation | undefined;
}

/** Brings reports forward through the loaded form's migrations, and remembers the steps so what points at fields can follow them. */
@RegisterController(ControllerKey.migration)
export class MigrationController extends Controller implements IMigrationController {
    private applied: ReadonlyArray<IFormMigration> = [];
    private _from?: string;

    get changes(): ReadonlyArray<string> {
        return this.applied.flatMap(step => step.changes);
    }

    get from(): string | undefined {
        return this._from;
    }

    public async migrate(data: IReportData): Promise<IReportData> {
        const form = this.manager.getFormController().form;
        const applied: Array<IFormMigration> = [];
        let migrated = data;

        // a template or preset names no edition, and is taken as the form's own
        while (migrated.version && migrated.version !== form.version) {
            const step = form.migrations.find(candidate => candidate.from === migrated.version);

            if (!step) {
                throw new Error(`"${form.name}" ${form.version} has no step bringing a report from ${migrated.version}.`);
            }

            migrated = await step.migrate(migrated);
            applied.push(step);
            this.emitActivity({ kind: "report-migrated", from: step.from, to: step.to });
        }

        this.applied = applied;
        this._from = data.version;
        this.emitChanged();

        return migrated;
    }

    public relocate(location: IFieldLocation): IFieldLocation | undefined {
        return this.applied.reduce<IFieldLocation | undefined>((current, step) => current && step.relocate(current), location);
    }

    public dispose(): void {
        this.applied = [];
        this._from = undefined;
    }
}
