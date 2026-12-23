import { fake } from "@common/testing";
import { FormModel } from "@forms/core";

/** The identity and state every fake form shares: clean, editable, and with no pages to number. */
const shared = {
    history: [],
    id: "form-1",
    // a fake skips the class's initializers, so it starts with none as a real one does
    linkedReports: [],
    mapper: undefined,
    mode: "editable",
    name: "Fake Form",
    status: "draft",
    type: "crash",
    version: "1.0",
    getIsDirty: () => false,
    // a fake has no pages, so an issue is on none and a check counts none
    getPageIdForIssue: () => undefined,
    getPages: () => [],
    // a fake has no pages, so no box waits for the host's number
    getUnassignedNumbers: () => []
} satisfies Partial<FormModel<any>>;

/** A form on the real FormModel's prototype, so it has every real method: the identity every validation test shares, clean and editable, with the members given laid over it. */
export function fakeForm(members: Partial<FormModel<any>> = {}): FormModel<any> {
    return fake(FormModel<any>, {
        ...shared,
        // a fake holds no behaviors, so running them leaves it as it is
        applyBehaviors(this: FormModel<any>) {
            return this;
        },
        // a fake holds no hints, so hinting leaves it as it is
        hintFields(this: FormModel<any>) {
            return this;
        },
        ...members
    });
}
