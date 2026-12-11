import { beforeEach, describe, expect, it } from "vitest";
import { IFormController, IOptionValue, IPopulateData, IReportData, ControllerManager, OptionFieldModel, StringFieldModel } from "@forms/core";

import { IPublicContactOrWarningData } from "../../src/mapping/public-contact-or-warning-data";
import { PublicContactOrWarningFormModel } from "../../src/models/public-contact-or-warning-form";
import { NatureOfContactSectionModel } from "../../src/models/record-page/nature-of-contact-section";
import { PrimaryReasonSectionModel } from "../../src/models/record-page/primary-reason-section";
import { RecordPageModel } from "../../src/models/record-page/record-page";
import { SearchesSectionModel } from "../../src/models/record-page/searches-section";
import { VehicleSectionModel } from "../../src/models/record-page/vehicle-section";
import { createForm } from "../fixtures/form";

const ford: IOptionValue = { value: "FORD", description: "Ford" };
const honda: IOptionValue = { value: "HOND", description: "Honda" };
const focus: IOptionValue = { value: "FOCUS", description: "Focus" };

/** A fresh warning loaded from a record holding the answers given, as the report viewer loads one. */
async function load(data: IPublicContactOrWarningData, readOnlyFields?: IPopulateData<IReportData>["readOnlyFields"]): Promise<PublicContactOrWarningFormModel> {
    const form = await createForm();
    return form.populate({ data: { name: form.name, status: form.status, type: form.type, version: form.version, ...data }, readOnlyFields });
}

describe("the 432's behaviors", () => {
    let controller: IFormController<PublicContactOrWarningFormModel>;

    beforeEach(async () => {
        controller = new ControllerManager().loadForm(await createForm());
    });

    /** The record page as the form holds it now. */
    function page(form: PublicContactOrWarningFormModel = controller.form): RecordPageModel {
        return form.getRecordPageCollection().getFirstPage<RecordPageModel>();
    }

    function vehicle(form?: PublicContactOrWarningFormModel): VehicleSectionModel {
        return page(form).get<VehicleSectionModel>(page(form).vehicleSection);
    }

    function searches(form?: PublicContactOrWarningFormModel): SearchesSectionModel {
        return page(form).getSearchesSection();
    }

    describe("the vehicle's model", () => {
        const binding = () => controller.getPageBinding(controller.form.recordPage, page().id!).getSection(page().vehicleSection);

        it("is closed until a make is picked", () => {
            expect(vehicle().get<OptionFieldModel>(vehicle().model).disabledReasons).toEqual(["answer"]);

            binding().setValue(vehicle().make, ford);

            expect(vehicle().get<OptionFieldModel>(vehicle().model).getIsEnabled()).toBe(true);
        });

        it("is cleared by a new make", () => {
            binding().setValue(vehicle().make, ford);
            binding().setValue(vehicle().model, focus);

            binding().setValue(vehicle().make, honda);

            expect(vehicle().get<OptionFieldModel>(vehicle().model).getIsEmpty()).toBe(true);
        });

        it("keeps what a loaded record holds", async () => {
            const loaded = await load({ vehicleMake: ford, vehicleModel: focus });

            expect(vehicle(loaded).get<OptionFieldModel>(vehicle(loaded).model).getValue()).toEqual(focus);
            expect(vehicle(loaded).get<OptionFieldModel>(vehicle(loaded).model).getIsEnabled()).toBe(true);
        });
    });

    describe("a Specify box", () => {
        it("is closed until its Other is ticked", () => {
            const nature = () => page().get<NatureOfContactSectionModel>(page().natureOfContactSection);
            const reason = () => page().get<PrimaryReasonSectionModel>(page().primaryReasonSection);

            expect(nature().get<StringFieldModel>(nature().otherSpecify).getIsEnabled()).toBe(false);
            expect(reason().get<StringFieldModel>(reason().otherSpecify).getIsEnabled()).toBe(false);
            expect(searches().getBasisOtherSpecify().getIsEnabled()).toBe(false);

            controller.getPageBinding(controller.form.recordPage, page().id!).getSection(page().natureOfContactSection).setValue(nature().other, true);
            controller.getPageBinding(controller.form.recordPage, page().id!).getSection(page().primaryReasonSection).setValue(reason().other, true);
            controller.getPageBinding(controller.form.recordPage, page().id!).getSection(page().searchesSection).setValue(searches().basisOther, true);

            expect(nature().get<StringFieldModel>(nature().otherSpecify).getIsEnabled()).toBe(true);
            expect(reason().get<StringFieldModel>(reason().otherSpecify).getIsEnabled()).toBe(true);
            expect(searches().getBasisOtherSpecify().getIsEnabled()).toBe(true);
        });
    });

    describe("a consent Yes/No pair", () => {
        const binding = () => controller.getPageBinding(controller.form.recordPage, page().id!).getSection(page().searchesSection);

        it("is closed until its box is ticked", () => {
            expect(searches().getConsentSearchRequestedYes().disabledReasons).toEqual(["answer"]);
            expect(searches().getConsentGivenNo().disabledReasons).toEqual(["answer"]);

            binding().setValue(searches().consentSearchRequested, true);

            expect(searches().getConsentSearchRequestedYes().getIsEnabled()).toBe(true);
            expect(searches().getConsentSearchRequestedNo().getIsEnabled()).toBe(true);
            expect(searches().getConsentGivenYes().getIsEnabled()).toBe(false);
        });

        it("is cleared and closed as its box is unticked", () => {
            binding().setValue(searches().consentGiven, true);
            binding().update({ update: section => section.selectConsentGiven(section.consentGivenYes) });

            binding().setValue(searches().consentGiven, false);

            expect(searches().getConsentGivenYes().getValue()).toBe(false);
            expect(searches().getConsentGivenYes().disabledReasons).toEqual(["answer"]);
        });

        it("keeps what a loaded record holds, even with its box unticked", async () => {
            const loaded = await load({ searchesConsentGiven: false, searchesConsentGivenYes: true });

            expect(searches(loaded).getConsentGivenYes().getValue()).toBe(true);
            expect(searches(loaded).getConsentGivenYes().getIsEnabled()).toBe(false);
        });

        /** The pair's box sets only its own reason, so ticking it can't undo the host's lock. */
        it("stays locked by the host when its box is ticked", async () => {
            const loaded = await load({ searchesConsentGiven: true, searchesConsentGivenYes: false }, { searchesConsentGivenYes: true });

            expect(searches(loaded).getConsentGivenYes().getIsLocked()).toBe(true);
            expect(searches(loaded).getConsentGivenNo().getIsEnabled()).toBe(true);
        });
    });
});
