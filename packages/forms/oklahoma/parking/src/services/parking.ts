import { isOptionValue, Dropzone, FieldModel, FormModel, FormModelConstructor, IControllerManager, IOptionValue, PageCollection, PersonDropzoneFields, TValueType, VehicleDropzoneFields, ViolationDropzoneFields } from "@forms/core";
import { IViolation } from "@forms/feature-violations";
import { IValueListService, ValueListId } from "@forms/value-lists";
import { createService, Singleton } from "@shrub/core";

import { CitationPageModel } from "../models/citation-page/citation-page";
import { DetailPageModel } from "../models/detail-page/detail-page";
import { OKParkingFormModel } from "../models/parking-form";
import { OKParkingFormSchema } from "../models/parking-form-schema";
import { OKParkingValueListId } from "../value-lists";

export const IOKParkingService = createService<IOKParkingService>("forms-ok-parking-service");

/** Backs the OKC parking form, reaching every value list its option fields draw on by id. */
export interface IOKParkingService {
    /** Returns a new detail page with the dropped person data applied to the registered owner section. */
    applyOwnerDropzone(page: DetailPageModel, dropzone: Dropzone): DetailPageModel;
    /** Returns a new citation page with the dropped vehicle data applied to the vehicle section. */
    applyVehicleDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel;
    /** Returns a new citation page with the dropped violation data applied to the violation boxes. */
    applyViolationDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel;
    /** Writes the chosen violations onto the form, one citation page each, and adds the pages the extra ones need. */
    applyViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<OKParkingFormModel>): Promise<void>;
    /** Narrows the given violations to those the citation pages already carry. */
    getAppliedViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<OKParkingFormModel>): ReadonlyArray<IViolation>;
    /** Loads the options for the form's county field. */
    getCountyOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the registered owner's state field. */
    getStateOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the vehicle make field. */
    getVehicleMakeOptions(): Promise<Array<IOptionValue>>;
    /** Returns the dropped vehicle with its make turned from the arrival name into the stored code, dropped if unrecognized. Await this before applying the dropzone, so a name with no code never reaches the form. */
    resolveVehicleDropzone(dropzone: Dropzone): Promise<Dropzone>;
}

@Singleton
export class OKParkingService implements IOKParkingService {
    constructor(@IValueListService private readonly valueListService: IValueListService) {
    }

    applyOwnerDropzone(page: DetailPageModel, dropzone: Dropzone): DetailPageModel {
        const ownerSection = page.getRegisteredOwnerSection();
        const updatedSection = dropzone.applyTo(ownerSection, {
            [PersonDropzoneFields.firstName]: ownerSection.firstName,
            [PersonDropzoneFields.middleName]: ownerSection.middleName,
            [PersonDropzoneFields.lastName]: ownerSection.lastName,
            [PersonDropzoneFields.address]: ownerSection.address,
            [PersonDropzoneFields.city]: ownerSection.city,
            [PersonDropzoneFields.zipCode]: ownerSection.zipCode
        });

        return page.set(page.registeredOwnerSection, updatedSection).setDropzone(dropzone);
    }

    applyVehicleDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel {
        const vehicleSection = page.getVehicleSection();
        const updatedSection = dropzone.applyTo(vehicleSection, {
            [VehicleDropzoneFields.make]: vehicleSection.make
        });

        return page.set(page.vehicleSection, updatedSection).setDropzone(dropzone);
    }

    applyViolationDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel {
        const violationSection = page.getViolationSection();
        const updatedSection = dropzone.applyTo(violationSection, {
            [ViolationDropzoneFields.code]: violationSection.code,
            [ViolationDropzoneFields.description]: violationSection.description
        });

        // a dropped violation is on the citation exactly as a chosen one is, so its boxes lock the same way
        const locked = updatedSection
            .set(updatedSection.code, lock(updatedSection.getCode()))
            .set(updatedSection.description, lock(updatedSection.getDescription()));

        return page.set(page.violationSection, locked).setDropzone(dropzone);
    }

    getAppliedViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<OKParkingFormModel>): ReadonlyArray<IViolation> {
        const formSchema = FormModel.getSchema<OKParkingFormSchema>(formCtor);
        const pages = controllers.getFormController().form.get<PageCollection>(formSchema.citationPage).getPages<CitationPageModel>();

        // the citation prints the agency's own code in its violation block, so that is what identifies a charge; in capitals, as the box keeps it
        const carried = new Set(pages.map(page => String(page.getViolationSection().getCode().getValue()).toUpperCase()).filter(Boolean));

        return violations.filter(violation => carried.has(violation.code.toUpperCase()));
    }

    async applyViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<OKParkingFormModel>): Promise<void> {
        if (!violations.length) {
            return;
        }

        const controller = controllers.getFormController();
        const formSchema = FormModel.getSchema<OKParkingFormSchema>(formCtor);

        const pages = controller.form.get<PageCollection>(formSchema.citationPage).getPages<CitationPageModel>();

        // fills the first empty page, then adds pages, so picking again adds rather than rewrites
        const empty = pages.findIndex(page => page.getViolationSection().getCode().getIsEmpty() && page.getViolationSection().getDescription().getIsEmpty());
        const start = empty < 0 ? pages.length : empty;

        // initialize must be awaited, since it is what creates the page's sections and registers its dropzones
        for (let index = pages.length; index < start + violations.length; index++) {
            await controller.addPage(formSchema.citationPage);
        }

        // the date, time and location are copied from the first page, one run giving one of each
        const first = controller.form.get<PageCollection>(formSchema.citationPage).getFirstPage<CitationPageModel>();
        const date = first.getViolationSection().getDate().getValue();
        const time = first.getViolationSection().getTime().getValue();
        const location = first.getViolationSection().getLocation().getValue();

        controller.update({ update: form => {
            let collection = form.get<PageCollection>(formSchema.citationPage);

            violations.forEach((violation, offset) => {
                const index = start + offset;
                const page = collection.pages[index] as CitationPageModel;
                const section = page.getViolationSection();

                const updated = section
                    .set(section.code, lock(section.getCode().setValue(violation.code)))
                    .set(section.description, lock(section.getDescription().setValue(violation.description)))
                    .set(section.date, section.getDate().setValue(date))
                    .set(section.time, section.getTime().setValue(time))
                    .set(section.location, section.getLocation().setValue(location));

                let result = page.set(page.violationSection, updated);

                // a fine is written into the payment block too; without one the clerk fills it
                if (violation.fine !== undefined) {
                    const payment = result.getPaymentSection();
                    result = result.set(result.paymentSection, payment.set(payment.amountDue, lock(payment.getAmountDue().setValue(violation.fine))));
                }

                collection = collection.replace(index, result);
            });

            return form.set(formSchema.citationPage, collection);
        }, reason: { kind: "violations-added", codes: violations.map(violation => violation.statute ?? violation.code) } });
    }

    async getCountyOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(OKParkingValueListId.county);
    }

    async getStateOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(ValueListId.state);
    }

    async getVehicleMakeOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(ValueListId.vehicleMake);
    }

    async resolveVehicleDropzone(dropzone: Dropzone): Promise<Dropzone> {
        const fields = dropzone.getFields();
        const makeField = fields[VehicleDropzoneFields.make];
        const makeValue = makeField?.getValue();

        // an unrecognized name is cleared rather than carried onto the form
        const make = isOptionValue(makeValue) ? await this.valueListService.findByDescription(
            ValueListId.vehicleMake,
            makeValue.description) : undefined;

        return dropzone.setFields({
            ...fields,
            [VehicleDropzoneFields.make]: makeField?.setValue(make ?? { value: "", description: "" })
        });
    }

    /** Copies the registry's options before handing them out, so a select's list isn't the value list service's own cached one, and can't be mutated out from under the next form that asks for it. */
    private async getOptions(listId: string, parentValue?: string): Promise<Array<IOptionValue>> {
        return [...await this.valueListService.getOptions(listId, parentValue)];
    }
}

/** Returns the field disabled, which is how a box filled in from the violation list is marked as not hand-editable. */
function lock<TField extends FieldModel<TValueType>>(field: TField): TField {
    return field.setDisabled("form", true);
}
