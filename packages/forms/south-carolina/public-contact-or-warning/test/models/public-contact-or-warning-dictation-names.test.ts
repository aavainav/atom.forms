import { describe, expect, it } from "vitest";
import { FormModel } from "@forms/core";

import { PublicContactOrWarningFormModel } from "../../src/models/public-contact-or-warning-form";
import { PublicContactOrWarningFormSchema } from "../../src/models/public-contact-or-warning-form-schema";
import "../fixtures/form";

const schema = FormModel.getSchema<PublicContactOrWarningFormSchema>(PublicContactOrWarningFormModel);

describe("the public contact or warning's names for dictation", () => {
    it("names the sections that each have an Other (Specify)", () => {
        expect(schema.natureOfContactSection.dictationName).toBe("nature");
        expect(schema.primaryReasonSection.dictationName).toBe("reason");
        expect(schema.searchesSection.dictationName).toBe("search");
    });

    it("names each Other by \"other\" rather than its label, and its blank specify box by \"specify\"", () => {
        expect(schema.natureOfContactFields.natureOther.dictationLabel).toBe(false);
        expect(schema.natureOfContactFields.natureOther.dictationNames).toEqual(["other"]);
        expect(schema.natureOfContactFields.natureOtherSpecify.dictationNames).toEqual(["specify"]);
        expect(schema.searchesFields.searchesBasisOtherSpecify.dictationNames).toEqual(["specify"]);
    });

    it("keeps the consent Yes and No boxes' labels from catching other words, naming them instead", () => {
        expect(schema.searchesFields.searchesConsentGivenYes.dictationLabel).toBe(false);
        expect(schema.searchesFields.searchesConsentGivenYes.dictationNames).toEqual(["consent given yes"]);
        expect(schema.searchesFields.searchesConsentSearchRequestedNo.dictationNames).toEqual(["consent requested no"]);
    });

    it("spells out its abbreviations", () => {
        expect(schema.personFields.personMiddleInitial.dictationNames).toEqual(["middle initial"]);
        expect(schema.routeFields.routeType.dictationNames).toEqual(["route type"]);
        expect(schema.stopFields.stopCounty.dictationNames).toEqual(["county"]);
        expect(schema.vehicleFields.vehicleLicenseNumber.dictationNames).toEqual(["plate", "tag", "vehicle license"]);
        expect(schema.officerFields.officerScCjaNumber.dictationNames).toEqual(["cja", "cja number"]);
    });
});
