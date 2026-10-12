import type { FormMode, FormModel } from "@forms/core";

import type { IViolationBinding } from "../../src/models/violation-binding";

/** What a stub form is told about itself. */
interface IStubFormOptions {
    /** The names of the page sets the form has locked. */
    readonly lockedPageSets?: ReadonlyArray<string>;
    readonly mode?: FormMode;
}

/** A form answering only what the violations package asks: its mode, pages and locks; every stub has the same id. */
export function createStubForm({ lockedPageSets = [], mode = "editable" }: IStubFormOptions = {}): FormModel<any> {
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
