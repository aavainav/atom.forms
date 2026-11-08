import { IForm, FormModel, FormType } from "./form";
import { ICitationFormSettings } from "./form-settings";
import { defineWorkflow, IWorkflow } from "./workflow";

import { citationFormSettingsSchema } from "../schemas/form-settings";

/** Defines the citation form. */
export interface ICitationForm extends IForm {
    /** Returns a form with the date of violation set. */
    setDateOfViolation(): this;
    /** Returns a form with the date the citation was issued set. */
    setIssuedDate(): this;
    /** Returns a form with the time the citation was issued set. */
    setIssuedTime(): this;
    /** Returns a form with the ticket number for the citation set. */
    setTicketNumber(): this;
    /** Returns a form with the time of violation set. */
    setTimeOfViolation(): this;
}

/** A citation is issued once, which stamps when and closes the whole of it. */
export const citationWorkflow: IWorkflow = defineWorkflow({
    id: "citation",
    locks: { issued: form => form.setMode("viewable") },
    transitions: {
        issue: {
            effect: form => (form as CitationForm<any>).setIssuedDate().setIssuedTime(),
            from: ["draft", "inProgress"],
            icon: "check2-circle",
            mode: "editable",
            title: "Issue",
            to: "issued"
        }
    },
    version: "1"
});

/** Base class for a citation form; its setters return a new form. */
export abstract class CitationForm<TData extends object> extends FormModel<TData> implements ICitationForm {
    public readonly settings: ICitationFormSettings = { lockAdditionalPages: true };
    readonly type: FormType = "citation";

    protected readonly settingsSchema = citationFormSettingsSchema;

    /** Starts the form stamped with the date and time of violation, and with the ticket number where the form issues its own. */
    public async initialize(): Promise<this> {
        const form = await super.initialize();

        return form
            .setDateOfViolation()
            .setTimeOfViolation()
            .setTicketNumber();
    }

    public locksAdditionalPages(): boolean {
        return this.settings.lockAdditionalPages;
    }

    abstract setDateOfViolation(): this;
    abstract setIssuedDate(): this;
    abstract setIssuedTime(): this;
    abstract setTicketNumber(): this;
    abstract setTimeOfViolation(): this;
}
