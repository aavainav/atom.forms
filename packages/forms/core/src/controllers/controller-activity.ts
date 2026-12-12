import { FormLayout, IWizardStepFocus } from "./layout-controller";
import { FormModel } from "../models/form";
import { DraggableItemType } from "../models/import/draggable-item";
import { IPagePosition } from "../models/page";

/** A value that changed: what it was, and what it became. */
export interface IChange<T> {
    /** What it was. */
    readonly from: T;
    /** What it became. */
    readonly to: T;
}

/** What was dropped onto the form. */
export interface IDrop {
    /** The kind of item dropped. */
    readonly type: DraggableItemType;
}

/** The editor that changed an external field. */
export interface IExternalEdit {
    /** The product it was made in. */
    readonly vendor: string;
}

/** A number the host gave a page, released as the page was removed, and where the page sat. */
export interface INumberRelease extends IPagePosition {
    /** The number released. */
    readonly number: string;
}

/** What a validation found. */
export interface IValidationSummary {
    /** The fields the issues are on, each once. */
    readonly fields: ReadonlyArray<string>;
    /** How many issues were found. */
    readonly issueCount: number;
}

/** Every kind of activity a controller reports on its own, and what each carries. A package adds its own kinds by declaration merging. */
export interface IControllerActivityMap {
    /** The report was laid out differently, as the officer switched between the paper form and the wizard. */
    "layout-changed": IChange<FormLayout>;
    /** A number the host gave a page was released, as the page was removed. */
    "number-released": INumberRelease;
    /** A different page came into view. */
    "page-focused": IPagePosition;
    /** A report was brought forward one edition when it was opened: the edition it was, and the one it became. */
    "report-migrated": IChange<string>;
    /** A different wizard step came into view: the step, and the entry and its step when it is inside a list. */
    "step-focused": IWizardStepFocus;
    /** The form was validated. */
    "validated": IValidationSummary;
}

/** Every kind of activity that comes with a change to the form, and what each carries. A package adds its own kinds by declaration merging. */
export interface IFormActivityMap {
    /** A drag-and-drop populated fields. */
    "dropped": IDrop;
    /** A third-party editor changed an external field. */
    "external-edited": IExternalEdit;
    /** A page was added to a set of pages, and where the new page sits. */
    "page-added": IPagePosition;
    /** A page was removed, and where it sat. */
    "page-removed": IPagePosition;
}

/** Something a controller reports: a kind, and what that kind carries. */
export type ControllerActivity = { [K in keyof IControllerActivityMap]: { readonly kind: K } & IControllerActivityMap[K] }[keyof IControllerActivityMap];

/** Something that came with a change to the form: a kind, and what that kind carries. */
export type FormActivity = { [K in keyof IFormActivityMap]: { readonly kind: K } & IFormActivityMap[K] }[keyof IFormActivityMap];

/** An activity a controller reported. */
export interface IControllerActivityEventArgs {
    /** What it reported. */
    readonly activity: ControllerActivity;
}

/** An activity that came with a change to the form, and the form it produced. */
export interface IFormActivityEventArgs<TForm extends FormModel<any> = FormModel<any>> {
    /** What the change was. */
    readonly activity: FormActivity;
    /** The form the change produced. */
    readonly form: TForm;
}

/** What the manager relays: an activity, with the form it produced when it came with a change to one. */
export type ActivityEventArgs = IControllerActivityEventArgs | IFormActivityEventArgs;
