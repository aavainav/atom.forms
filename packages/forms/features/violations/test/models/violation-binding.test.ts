// @vitest-environment jsdom
// the fake form is built on the real FormModel, and the @forms/core barrel needs a document
import { describe, expect, it } from "vitest";

import { isViolationsClosed } from "../../src/models/violation-binding";
import { createBinding, createFakeForm } from "../fixtures/fake-form";

describe("isViolationsClosed", () => {
    const binding = createBinding();

    it("is false for an editable form that has locked nothing", () => {
        expect(isViolationsClosed(createFakeForm(), binding)).toBe(false);
    });

    it("is true once the form is no longer editable, whatever it has locked", () => {
        expect(isViolationsClosed(createFakeForm({ mode: "reviewable" }), binding)).toBe(true);
        expect(isViolationsClosed(createFakeForm({ mode: "viewable" }), binding)).toBe(true);
    });

    it("is true while the form has locked the pages a violation lands on, though it is still editable", () => {
        expect(isViolationsClosed(createFakeForm({ lockedPageSets: ["citation"] }), binding)).toBe(true);
    });

    it("is false while the form has locked only some other set of pages", () => {
        expect(isViolationsClosed(createFakeForm({ lockedPageSets: ["notice"] }), binding)).toBe(false);
    });

    it("follows the page the binding names, not a fixed one", () => {
        expect(isViolationsClosed(createFakeForm({ lockedPageSets: ["notice"] }), { ...binding, pageName: "notice" })).toBe(true);
    });

    it("is false for a binding that names a page the form does not have", () => {
        expect(isViolationsClosed(createFakeForm({ lockedPageSets: ["citation", "notice"] }), { ...binding, pageName: "missing" })).toBe(false);
    });
});
