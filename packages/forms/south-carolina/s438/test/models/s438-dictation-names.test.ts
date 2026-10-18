import { describe, expect, it } from "vitest";
import { FormModel } from "@forms/core";

import { S438FormModel } from "../../src/models/s438-form";
import { S438FormSchema } from "../../src/models/s438-form-schema";
import "../fixtures/form";

const schema = FormModel.getSchema<S438FormSchema>(S438FormModel);

describe("the S438's names for dictation", () => {
    it("names the violator, owner and court sections on both pages, as they repeat a name and address", () => {
        expect([schema.violatorSection, schema.trialViolatorSection].map(section => section.dictationName)).toEqual(["violator", "violator"]);
        expect([schema.ownerSection, schema.trialOwnerSection].map(section => section.dictationName)).toEqual(["owner", "owner"]);
        expect([schema.courtSection, schema.trialCourtSection].map(section => section.dictationName)).toEqual(["court", "court"]);
        expect(schema.violationLocationSection.dictationName).toBe("location");
        expect(schema.trialCourtInformationSection.dictationName).toBe("disposition");
    });

    it("keeps a Yes or No box's label from catching other words, naming it instead", () => {
        for (const field of [schema.violatorFields.violatorCommercialDriverLicenseYes, schema.trialViolatorFields.trialViolatorCommercialDriverLicenseYes]) {
            expect(field.dictationLabel).toBe(false);
            expect(field.dictationNames).toEqual(["cdl yes"]);
        }

        expect(schema.trialViolationFields.trialViolationCourtAppearanceRequiredNo.dictationLabel).toBe(false);
        expect(schema.trialViolationFields.trialViolationCourtAppearanceRequiredNo.dictationNames).toEqual(["court appearance no"]);
    });

    it("knows the plate, driver license and officer by names easier to say, on both pages", () => {
        expect(schema.vehicleFields.vehicleLicenseNumber.dictationNames).toEqual(["plate", "tag"]);
        expect(schema.trialVehicleFields.trialVehicleLicenseNumber.dictationNames).toEqual(["plate", "tag"]);
        expect(schema.violatorFields.violatorDriverLicenseNumber.dictationNames).toEqual(["driver license", "driver license number"]);
        expect(schema.arrestingOfficerFields.arrestingOfficerName.dictationNames).toEqual(["officer", "officer name"]);
    });

    it("spells out the trial page's abbreviations", () => {
        expect(schema.trialVehicleFields.trialVehicleMotorcycle.dictationNames).toEqual(["motorcycle"]);
        expect(schema.trialCourtInformationFields.trialCourtInformationCaseBeforeMunicipalCourt.dictationNames).toEqual(["municipal court"]);
        expect(schema.trialCourtInformationFields.trialCourtInformationAmountCollected.dictationNames).toEqual(["amount collected"]);
    });
});
