import { fake } from "@common/testing";
import { CrashForm, FormModel } from "@forms/core";

/** The identity and state every fake form shares: clean, editable, and with no pages to number. */
const shared = {
    history: [],
    id: "form-1",
    mapper: undefined,
    mode: "editable",
    name: "Fake Form",
    status: "draft",
    type: "crash",
    version: "1.0",
    getIsDirty: () => false,
    // a fake has no pages, so no box waits for the host's number
    getUnassignedNumbers: () => []
} satisfies Partial<FormModel<any>>;

/** A form on the real FormModel's prototype, so it has every real method: the identity every report-viewer test shares, clean and editable, with the members given laid over it. */
export function fakeForm(members: Partial<FormModel<any>> = {}): FormModel<any> {
    return fake(FormModel<any>, {
        ...shared,
        // a fake holds no hints, so hinting leaves it as it is
        hintFields(this: FormModel<any>) {
            return this;
        },
        ...members
    });
}

/** A crash report on the real CrashForm's prototype, as `fakeForm` is, for what asks whether a form is a crash report: who a citation can be written for, what it would start with, and the citations written from it. */
export function fakeCrashForm(members: Partial<CrashForm<any>> = {}): CrashForm<any> {
    return fake(CrashForm<any>, {
        ...shared,
        hintFields(this: CrashForm<any>) {
            return this;
        },
        // a fake skips the class's initializers, so it starts with none as a real one does
        linkedCitations: [],
        ...members
    });
}
