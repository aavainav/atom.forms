import { IControllerManager, FormModel } from "@forms/core";

import { IViolation } from "./violation";

/** Violations added from the panel. */
export interface IViolationsAdded {
    /** The codes of the violations added. */
    readonly codes: ReadonlyArray<string>;
}

declare module "@forms/core" {
    interface IFormActivityMap {
        /** Violations were added from the panel rather than dragged. */
        "violations-added": IViolationsAdded;
    }
}

/** Describes how a form takes the violations chosen in the selector. */
export interface IViolationBinding {
    /** The id of the violation list this form draws its charges from. */
    readonly listId: string;
    /** The name of the page definition carrying one violation, which repeats once per violation beyond the first. */
    readonly pageName: string;

    /** Applies the chosen violations to the form, adding a page per violation beyond the first. */
    apply: (controllers: IControllerManager, violations: ReadonlyArray<IViolation>) => Promise<void>;

    /** Narrows the violations to those the form already carries, as a subset of the loaded list rather than bare codes, so the selector never has to match a stored string back to a row. */
    getApplied: (controllers: IControllerManager, violations: ReadonlyArray<IViolation>) => ReadonlyArray<IViolation>;
}

/** Whether the form has closed its violations: it is no longer editable, or it has locked the pages a violation lands on, which is what the binding names. */
export function isViolationsClosed(form: FormModel<any>, binding: IViolationBinding): boolean {
    return form.mode !== "editable" || form.getChildDefinitions().some(definition => definition.name === binding.pageName && form.isPageSetLocked(definition));
}
