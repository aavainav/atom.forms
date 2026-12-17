import { isOptionValue, Dropzone, FieldModel, FormModel, FormModelConstructor, IControllerManager, IOptionValue, PageCollection, PersonDropzoneFields, TValueType, VehicleDropzoneFields, ViolationDropzoneFields } from "@forms/core";
import { IViolation } from "@forms/feature-violations";
import { IValueListService, ValueListId } from "@forms/value-lists";
import { createService, Singleton } from "@shrub/core";

import { CitationPageModel } from "../models/citation-page/citation-page";
import { GAUTCFormModel } from "../models/utc-form";
import { GAUTCFormSchema } from "../models/utc-form-schema";
import { GAUTCValueListId } from "../value-lists";

export const IGAUTCService = createService<IGAUTCService>("forms-ga-utc-service");

/** Backs the GA UTC, reaching every value list its option fields draw on by id. */
export interface IGAUTCService {
    /** Returns a new citation page with the dropped vehicle data applied to the vehicle boxes of Section I. */
    applyVehicleDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel;
    /** Returns a new citation page with the dropped violation data applied to the offense boxes of Section II. */
    applyViolationDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel;
    /** Writes the chosen violations onto the form, one citation page each, and adds the pages the extra ones need. */
    applyViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<GAUTCFormModel>): Promise<void>;
    /** Narrows the given violations to those the citation pages already carry. */
    getAppliedViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<GAUTCFormModel>): ReadonlyArray<IViolation>;
    /** Returns a new citation page with the dropped person data applied to Section I. */
    applyViolatorDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel;
    /** Loads the options for the citation's county box - the three counties the form prints beside it. */
    getCountyOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the violator's sex box. */
    getSexOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the citation's state boxes, which the violator, licence and registration boxes share. */
    getStateOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the vehicle make box. */
    getVehicleMakeOptions(): Promise<Array<IOptionValue>>;
    /** Loads the models belonging to the given make code; a blank or unrecognized code has none. */
    getVehicleModelOptions(makeCode: string): Promise<Array<IOptionValue>>;
    /** Turns the dropped make and model names into codes, dropping what is unrecognized; await before applying. */
    resolveVehicleDropzone(dropzone: Dropzone): Promise<Dropzone>;
}

@Singleton
export class GAUTCService implements IGAUTCService {
    constructor(@IValueListService private readonly valueListService: IValueListService) {
    }

    applyVehicleDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel {
        const vehicleSection = page.getVehicleSection();
        const updatedSection = dropzone.applyTo(vehicleSection, {
            [VehicleDropzoneFields.make]: vehicleSection.make,
            [VehicleDropzoneFields.model]: vehicleSection.model,
            [VehicleDropzoneFields.year]: vehicleSection.year
        });

        return page.set(page.vehicleSection, updatedSection).setDropzone(dropzone);
    }

    applyViolatorDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel {
        const violatorSection = page.getViolatorSection();
        const updatedSection = dropzone.applyTo(violatorSection, {
            [PersonDropzoneFields.firstName]: violatorSection.firstName,
            [PersonDropzoneFields.middleName]: violatorSection.middleName,
            [PersonDropzoneFields.lastName]: violatorSection.lastName,
            [PersonDropzoneFields.address]: violatorSection.address,
            [PersonDropzoneFields.city]: violatorSection.city,
            [PersonDropzoneFields.zipCode]: violatorSection.zipCode
        });

        return page.set(page.violatorSection, updatedSection).setDropzone(dropzone);
    }

    applyViolationDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel {
        const offenseSection = page.getOffenseSection();
        const updatedSection = dropzone.applyTo(offenseSection, {
            [ViolationDropzoneFields.description]: offenseSection.description,
            [ViolationDropzoneFields.statute]: offenseSection.codeSection
        });

        // a dropped violation is on the citation exactly as a chosen one is, so its boxes lock the same way
        const locked = updatedSection
            .set(updatedSection.codeSection, lock(updatedSection.getCodeSection()))
            .set(updatedSection.description, lock(updatedSection.getDescription()));

        return page.set(page.offenseSection, locked).setDropzone(dropzone);
    }

    getAppliedViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<GAUTCFormModel>): ReadonlyArray<IViolation> {
        const formSchema = FormModel.getSchema<GAUTCFormSchema>(formCtor);
        const pages = controllers.getFormController().form.get<PageCollection>(formSchema.citationPage).getPages<CitationPageModel>();

        // a charge is identified by its statute, or its code when it has none; in capitals, as the box keeps it
        const carried = new Set(pages.map(page => String(page.getOffenseSection().getCodeSection().getValue()).toUpperCase()).filter(Boolean));

        return violations.filter(violation => carried.has((violation.statute ?? violation.code).toUpperCase()));
    }

    async applyViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<GAUTCFormModel>): Promise<void> {
        if (!violations.length) {
            return;
        }

        const controller = controllers.getFormController();
        const formSchema = FormModel.getSchema<GAUTCFormSchema>(formCtor);

        const pages = controller.form.get<PageCollection>(formSchema.citationPage).getPages<CitationPageModel>();

        // fills the first empty page, then adds pages, so picking again adds rather than rewrites
        const empty = pages.findIndex(page => page.getOffenseSection().getCodeSection().getIsEmpty() && page.getOffenseSection().getDescription().getIsEmpty());
        const start = empty < 0 ? pages.length : empty;

        // initialize must be awaited, since it is what creates the page's sections and registers its dropzones
        for (let index = pages.length; index < start + violations.length; index++) {
            await controller.addPage(formSchema.citationPage);
        }

        controller.update({ update: form => {
            let collection = form.get<PageCollection>(formSchema.citationPage);

            violations.forEach((violation, offset) => {
                const index = start + offset;
                const page = collection.pages[index] as CitationPageModel;
                const section = page.getOffenseSection();

                let updated = section
                    .set(section.codeSection, lock(section.getCodeSection().setValue(violation.statute ?? violation.code)))
                    .set(section.description, lock(section.getDescription().setValue(violation.description)));

                if (violation.isLocalOrdinance !== undefined) {
                    updated = updated.selectAuthority(violation.isLocalOrdinance ? updated.localOrdinance : updated.stateLaw);
                    updated = updated
                        .set(updated.stateLaw, lock(updated.getStateLaw()))
                        .set(updated.localOrdinance, lock(updated.getLocalOrdinance()));
                }

                collection = collection.replace(index, page.set(page.offenseSection, updated));
            });

            return form.set(formSchema.citationPage, collection);
        }, reason: { kind: "violations-added", codes: violations.map(violation => violation.statute ?? violation.code) } });
    }

    async getCountyOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(GAUTCValueListId.county);
    }

    async getSexOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(GAUTCValueListId.sex);
    }

    async getStateOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(ValueListId.state);
    }

    async getVehicleMakeOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(ValueListId.vehicleMake);
    }

    async getVehicleModelOptions(makeCode: string): Promise<Array<IOptionValue>> {
        return this.getOptions(ValueListId.vehicleModel, makeCode);
    }

    async resolveVehicleDropzone(dropzone: Dropzone): Promise<Dropzone> {
        const fields = dropzone.getFields();
        const makeField = fields[VehicleDropzoneFields.make];
        const modelField = fields[VehicleDropzoneFields.model];
        const makeValue = makeField?.getValue();
        const modelValue = modelField?.getValue();

        // unrecognized names are cleared; the make is resolved first, since a model name is unique only under a make
        const make = isOptionValue(makeValue) ? await this.valueListService.findByDescription(
            ValueListId.vehicleMake,
            makeValue.description) : undefined;

        const model = make && isOptionValue(modelValue) ? await this.valueListService.findByDescription(
            ValueListId.vehicleModel,
            modelValue.description,
            make.value) : undefined;

        return dropzone.setFields({
            ...fields,
            [VehicleDropzoneFields.make]: makeField?.setValue(make ?? { value: "", description: "" }),
            [VehicleDropzoneFields.model]: modelField?.setValue(model ?? { value: "", description: "" })
        });
    }

    /** Copies the options so a select never mutates the service's cached list. */
    private async getOptions(listId: string, parentValue?: string): Promise<Array<IOptionValue>> {
        return [...await this.valueListService.getOptions(listId, parentValue)];
    }
}

/** Returns the field disabled, which is how a box filled in from the violation list is marked as not hand-editable. */
function lock<TField extends FieldModel<TValueType>>(field: TField): TField {
    return field.setDisabled("form", true);
}
