import { IForm, FormModel, FormType } from "./form";
import { defineWorkflow, IWorkflow } from "./workflow";

import { ICitationCandidate, ICitationPrefill, IReportReference } from "../mapping/data/citation-prefill";
import { ICrash } from "../mapping/data/crash";
import { ICrashReportData } from "../mapping/data/report-data";
import { IPopulateData } from "../mapping/form-mapper";

import { withChanges } from "../utils/clone";

/** Defines the crash form. */
export interface ICrashForm extends IForm {
    /** The citations written from the report, each `pageId` the person it was written for; saved with it as `linkedCitations`. */
    readonly linkedCitations: ReadonlyArray<IReportReference>;

    /** The people a citation can be written for; none on a crash form that cannot write one. */
    getCitationCandidates(): ReadonlyArray<ICitationCandidate>;
    /** What a citation written for the person would start with; undefined for a person the report does not hold. A report never saved has one too, to review, but has nothing yet to link to, so it is not sent. */
    getCitationPrefill(pageId: string): ICitationPrefill | undefined;
    /** Gets the mapped crash data. */
    getCrashData(): ICrash;

    /** Returns a form with the crash number set. */
    setCrashNumber(): this;
    /** Returns a form with the date of the crash set. */
    setDateOfCrash(): this;
    /** Returns a form holding the citations given in place of those it held. */
    setLinkedCitations(citations: ReadonlyArray<IReportReference>): this;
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
    readonly linkedCitations: ReadonlyArray<IReportReference> = [];
    readonly type: FormType = "crash";

    /** The report's data, with the citations written from it. */
    public extractData(): ICrashReportData {
        const data = super.extractData();
        return this.linkedCitations.length ? { ...data, linkedCitations: this.linkedCitations } : data;
    }

    /** None, until a crash form says who on it a citation can be written for. */
    public getCitationCandidates(): ReadonlyArray<ICitationCandidate> {
        return [];
    }

    /** None, until a crash form says how its people fill a citation. */
    public getCitationPrefill(_pageId: string): ICitationPrefill | undefined {
        return undefined;
    }

    /** Populates the form, taking the citations written from it back from the data, mapper or not. */
    public populate(input: IPopulateData<ICrashReportData>): this | Promise<this> {
        const populated = super.populate(input);
        const link = (form: this): this => input.data.linkedCitations ? form.setLinkedCitations(input.data.linkedCitations) : form;

        return populated instanceof Promise ? populated.then(link) : link(populated);
    }

    public setLinkedCitations(linkedCitations: ReadonlyArray<IReportReference>): this {
        return withChanges(this, { linkedCitations });
    }

    abstract getCrashData(): ICrash;
    abstract setCrashNumber(): this;
    abstract setDateOfCrash(): this;
    abstract setTimeOfCrash(): this;
}
