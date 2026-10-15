import { IReportData } from "../mapping/data/report-data";
import { IFieldLocation } from "./field-locator";

/** One step bringing a report from an edition of a form to the next. */
export interface IFormMigration {
    /** What changed, a line each, for the officer. */
    readonly changes: ReadonlyArray<string>;
    /** The edition the step moves a report from. */
    readonly from: string;
    /** The edition the step moves a report to. */
    readonly to: string;

    /** Returns the report as the next edition holds it, stamped with that edition. */
    migrate(data: IReportData): Promise<IReportData>;
    /** Where a field of the earlier edition lives on the next; undefined when it is gone. */
    relocate(location: IFieldLocation): IFieldLocation | undefined;
}

/** A report brought up to a form's edition: its data, the edition it was saved on, and the steps that ran, in order. */
export interface IMigrationResult {
    readonly data: IReportData;
    readonly from: string | undefined;
    readonly steps: ReadonlyArray<IFormMigration>;
}

/** A step as a form writes it, typed by the two editions' data contracts; one class per step, in the newer edition's folder. */
export abstract class FormMigration<TFrom extends object, TTo extends object> implements IFormMigration {
    public abstract readonly changes: ReadonlyArray<string>;
    public abstract readonly from: string;
    public abstract readonly to: string;

    public async migrate(data: IReportData): Promise<IReportData> {
        if (data.version !== this.from) {
            throw new Error(`A step from ${this.from} cannot migrate a report on ${data.version}.`);
        }

        // checked above, so the report is the earlier edition's
        return { ...await this.apply(<TFrom & IReportData>data), version: this.to };
    }

    /** Fields keep their place unless a step says otherwise. */
    public relocate(location: IFieldLocation): IFieldLocation | undefined {
        return location;
    }

    /** Returns the whole report as the next edition holds it; the edition is stamped for it. */
    protected abstract apply(data: TFrom & IReportData): (TTo & IReportData) | Promise<TTo & IReportData>;
}
