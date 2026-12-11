import { fake } from "@common/testing";
import { FormMode, FormModel, PageDefinition } from "@forms/core";

import { IViolationBinding } from "../../src/models/violation-binding";

/** What a fake form is told about itself. */
interface IFakeFormOptions {
    /** The report's id, "form-1" unless told otherwise, so a test can swap a different form in. */
    readonly id?: string;
    /** The names of the page sets the form has locked. */
    readonly lockedPageSets?: ReadonlyArray<string>;
    readonly mode?: FormMode;
}

/** A form answering only what the violations package asks: its id, mode, pages and locks. */
export function createFakeForm({ id = "form-1", lockedPageSets = [], mode = "editable" }: IFakeFormOptions = {}): FormModel<any> {
    const definitions = [fake(PageDefinition, { name: "citation" }), fake(PageDefinition, { name: "notice" })];

    return fake(FormModel<any>, {
        getChildDefinitions: () => definitions,
        id,
        isPageSetLocked: definition => lockedPageSets.includes(definition.name),
        mode,
        // a fake holds no behaviors, so running them leaves it as it is
        applyBehaviors(this: FormModel<any>) {
            return this;
        },
        // a fake holds no hints, so hinting leaves it as it is
        hintFields(this: FormModel<any>) {
            return this;
        }
    });
}

/** A binding that lands violations on the page named "citation". */
export function createBinding(apply: IViolationBinding["apply"] = () => Promise.resolve()): IViolationBinding {
    return { apply, getApplied: () => [], listId: "list", pageName: "citation" };
}
