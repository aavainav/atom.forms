import { citationWorkflow, crashWorkflow, withChanges, ICrash, IWorkflow, CitationForm, CrashForm, DefinitionFactory } from "@forms/core";

/** The citation and crash families made concrete over no pages; their effect setters only note they were called. */
export class PresetCitationForm extends CitationForm<any> {
    public readonly workflow: IWorkflow = citationWorkflow;
    public readonly stamped: ReadonlyArray<string> = [];

    public setDateOfViolation(): this { return this; }
    public setIssuedDate(): this { return withChanges(this, { stamped: [...this.stamped, "date"] }); }
    public setIssuedTime(): this { return withChanges(this, { stamped: [...this.stamped, "time"] }); }
    public setTicketNumber(): this { return this; }
    public setTimeOfViolation(): this { return this; }
}

export class PresetCrashForm extends CrashForm<any> {
    public readonly workflow: IWorkflow = crashWorkflow;

    // no workflow reads the crash summary, so a test asking for it fails
    public getCrashData(): ICrash { throw new Error("A workflow test asked for the crash summary."); }
    public setCrashNumber(): this { return this; }
    public setDateOfCrash(): this { return this; }
    public setTimeOfCrash(): this { return this; }
}

export const presetCitationDefinition = DefinitionFactory.form("test-preset-citation", PresetCitationForm, {});
export const presetCrashDefinition = DefinitionFactory.form("test-preset-crash", PresetCrashForm, {});
