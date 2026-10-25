import { FormLayout, IWizardStepFocus } from "./layout-controller";
import { FormModel } from "../models/form";
import { DraggableItemType } from "../models/import/draggable-item";
import { IPagePosition } from "../models/page";

/** Every kind of activity a controller reports on its own, and what each carries. A package adds its own kinds by declaration merging. */
export interface IControllerActivityMap {
    /** The report was laid out differently, as the officer switched between the paper form and the wizard. */
    "layout-changed": { readonly from: FormLayout; readonly to: FormLayout };
    /** A number the host gave a page was released, as the page was removed, and where the page sat. */
    "number-released": IPagePosition & { readonly number: string };
    /** A different page came into view. */
    "page-focused": IPagePosition;
    /** A report was brought forward one edition when it was opened. */
    "report-migrated": { readonly from: string; readonly to: string };
    /** A different wizard step came into view: the step, and the entry and its step when it is inside a list. */
    "step-focused": IWizardStepFocus;
    /** The form was validated: how many issues were found, and the fields they are on, each once. */
    "validated": { readonly issueCount: number; readonly fields: ReadonlyArray<string> };
}

/** Every kind of activity that comes with a change to the form, and what each carries. A package adds its own kinds by declaration merging. */
export interface IFormActivityMap {
    /** A drag-and-drop populated fields. */
    "dropped": { readonly type: DraggableItemType };
    /** A third-party editor changed an external field. `vendor` is the product it was made in. */
    "external-edited": { readonly vendor: string };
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
