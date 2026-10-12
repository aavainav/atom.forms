import type { FormMode, FormModel } from "@forms/core";

import type { IViolationBinding } from "../../src/models/violation-binding";

/** What a fake form is told about itself. */
interface IFakeFormOptions {
    /** The names of the page sets the form has locked. */
    readonly lockedPageSets?: ReadonlyArray<string>;
    readonly mode?: FormMode;
}

/** A form answering only what the violations package asks: its mode, pages and locks; every fake has the same id. */
export function createFakeForm({ lockedPageSets = [], mode = "editable" }: IFakeFormOptions = {}): FormModel<any> {
    const definitions = [{ name: "citation" }, { name: "notice" }];

    return {
        getChildDefinitions: () => definitions,
        id: "form-1",
        isPageSetLocked: (definition: { name: string }) => lockedPageSets.includes(definition.name),
        mode,
        // a form with no numbers hands itself back, as the controller asks after every update
        numberPages() { return this; }
    } as unknown as FormModel<any>;
}

/** A binding that lands violations on the page named "citation". */
export function createBinding(apply: IViolationBinding["apply"] = () => Promise.resolve()): IViolationBinding {
    return { apply, getApplied: () => [], listId: "list", pageName: "citation" };
}
