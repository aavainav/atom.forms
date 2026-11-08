import { IForm, FormModel, FormType } from "./form";
import { IWarningFormSettings } from "./form-settings";
import { defineWorkflow, IWorkflow } from "./workflow";

import { warningFormSettingsSchema } from "../schemas/form-settings";

/** Defines the warning form. */
export interface IWarningForm extends IForm {
    /** Returns a form with the date the warning was issued set. */
    setIssuedDate(): this;
    /** Returns a form with the time the warning was issued set. */
    setIssuedTime(): this;
    /** Returns a form with the ticket number for the warning set. */
    setTicketNumber(): this;
}

/** A warning is issued once, which stamps when and closes the whole of it. */
export const warningWorkflow: IWorkflow = defineWorkflow({
    id: "warning",
    locks: { issued: form => form.setMode("viewable") },
    transitions: {
        issue: {
            effect: form => (form as WarningForm<any>).setIssuedDate().setIssuedTime(),
            from: ["draft", "inProgress"],
            icon: "check2-circle",
            mode: "editable",
            title: "Issue",
            to: "issued"
        }
    },
    version: "1"
});

/** Base class for a warning form; its setters return a new form. */
export abstract class WarningForm<TData extends object> extends FormModel<TData> implements IWarningForm {
    public readonly settings: IWarningFormSettings = {};
    readonly type: FormType = "warning";

    protected readonly settingsSchema = warningFormSettingsSchema;

    public async initialize(): Promise<this> {
        const form = await super.initialize();

        return form.setTicketNumber();
    }

    abstract setIssuedDate(): this;
    abstract setIssuedTime(): this;
    abstract setTicketNumber(): this;
}
