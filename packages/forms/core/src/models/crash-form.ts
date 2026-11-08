import { IForm, FormModel, FormType } from "./form";
import { ICrashFormSettings } from "./form-settings";
import { defineWorkflow, IWorkflow } from "./workflow";

import { ICrash } from "../mapping/data/crash";
import { crashFormSettingsSchema } from "../schemas/form-settings";

/** Defines the crash form. */
export interface ICrashForm extends IForm {
    /** Gets the mapped crash data. */
    getCrashData(): ICrash;

    /** Returns a form with the crash number set. */
    setCrashNumber(): this;
    /** Returns a form with the date of the crash set. */
    setDateOfCrash(): this;
    /** Returns a form with the time of the crash set. */
    setTimeOfCrash(): this;
}

/** A crash report is submitted, then approved or sent back; it closes when submitted and approved, and needs every comment resolved to move on. */
export const crashWorkflow: IWorkflow = defineWorkflow({
    id: "crash",
    locks: {
        approved: form => form.setMode("viewable"),
        inReview: form => form.setMode("viewable")
    },
    transitions: {
        approve: { from: ["inReview"], guards: ["noOpenComments"], icon: "check2-circle", mode: "reviewable", title: "Approve", to: "approved" },
        reject: { from: ["inReview"], guards: ["hasOpenComments"], icon: "x-circle", mode: "reviewable", title: "Reject", to: "rejected" },
        submit: { from: ["draft", "inProgress", "rejected"], guards: ["noOpenComments"], icon: "send", mode: "editable", title: "Submit for review", to: "inReview" }
    },
    version: "1"
});

/** Base class for a crash form; its setters return a new form. */
export abstract class CrashForm<TData extends object> extends FormModel<TData> implements ICrashForm {
    public readonly settings: ICrashFormSettings = {};
    readonly type: FormType = "crash";

    protected readonly settingsSchema = crashFormSettingsSchema;

    abstract getCrashData(): ICrash;
    abstract setCrashNumber(): this;
    abstract setDateOfCrash(): this;
    abstract setTimeOfCrash(): this;
}
