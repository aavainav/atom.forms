import { describe, expect, it } from "vitest";

import { isExternalContent, isFieldGroup, isOptionValue } from "../../src/utils/field-values";

const drawing = { image: "data:image/svg+xml,<svg/>", source: "<esd/>", vendor: "easy-street-draw" };

describe("isFieldGroup", () => {
    it("is true for an object that holds others by key", () => {
        expect(isFieldGroup({ name: "Dana" })).toBe(true);
        expect(isFieldGroup({})).toBe(true);
    });

    it("is false for what is not an object", () => {
        expect(isFieldGroup("Dana")).toBe(false);
        expect(isFieldGroup(4)).toBe(false);
        expect(isFieldGroup(true)).toBe(false);
        expect(isFieldGroup(undefined)).toBe(false);
    });

    it("is false for nothing, though nothing is typeof object", () => {
        expect(isFieldGroup(null)).toBe(false);
    });

    it("is false for a list, whatever it holds", () => {
        expect(isFieldGroup([])).toBe(false);
        expect(isFieldGroup([{ name: "Dana" }])).toBe(false);
    });

    it("is false for an option box's pair, which is one field and not two", () => {
        expect(isFieldGroup({ description: "AUTOMOBILE", value: "01" })).toBe(false);
    });

    it("is false for an editor's content, which is one field and not three", () => {
        expect(isFieldGroup(drawing)).toBe(false);
    });

    it("is true for an object that has a value and a description among more", () => {
        expect(isFieldGroup({ description: "AUTOMOBILE", value: "01", extra: true })).toBe(true);
    });

    it("is true for an object that has only one of the pair", () => {
        expect(isFieldGroup({ value: "01" })).toBe(true);
        expect(isFieldGroup({ description: "AUTOMOBILE" })).toBe(true);
    });
});

describe("isOptionValue", () => {
    it("is true for exactly a value and a description", () => {
        expect(isOptionValue({ description: "AUTOMOBILE", value: "01" })).toBe(true);
    });

    it("is false with either missing, or anything more", () => {
        expect(isOptionValue({ value: "01" })).toBe(false);
        expect(isOptionValue({ description: "AUTOMOBILE", value: "01", extra: true })).toBe(false);
        expect(isOptionValue("01")).toBe(false);
        expect(isOptionValue(null)).toBe(false);
    });
});

describe("isExternalContent", () => {
    it("is true for a picture and the vendor that made it, with or without its document", () => {
        expect(isExternalContent(drawing)).toBe(true);
        expect(isExternalContent({ image: drawing.image, vendor: drawing.vendor })).toBe(true);
    });

    it("is false without a picture or a vendor, or when either is not text", () => {
        expect(isExternalContent({ vendor: "easy-street-draw" })).toBe(false);
        expect(isExternalContent({ image: drawing.image })).toBe(false);
        expect(isExternalContent({ image: 4, vendor: "easy-street-draw" })).toBe(false);
        expect(isExternalContent([drawing])).toBe(false);
        expect(isExternalContent(null)).toBe(false);
    });
});
