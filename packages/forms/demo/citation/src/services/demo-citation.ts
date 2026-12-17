import { isOptionValue, Dropzone, FieldModel, FormModel, FormModelConstructor, IControllerManager, IOptionValue, PageCollection, PersonDropzoneFields, TValueType, VehicleDropzoneFields, ViolationDropzoneFields } from "@forms/core";
import { IViolation } from "@forms/feature-violations";
import { IValueListService, ValueListId } from "@forms/value-lists";
import { createService, Singleton } from "@shrub/core";

import { CitationPageModel } from "../models/citation-page/citation-page";
import { DemoCitationFormModel } from "../models/demo-citation-form";
import { DemoCitationFormSchema } from "../models/demo-citation-schema";
import { DemoCitationValueListId } from "../value-lists";

export const IDemoCitationService = createService<IDemoCitationService>("forms-demo-citation-service");

/** Backs the demo citation: what a drop or a chosen violation writes, and the lists its coded boxes draw on. */
export interface IDemoCitationService {
    /** Returns a new citation page with the dropped violation applied to its charge, the boxes it filled locked. */
    applyChargeDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel;
    /** Returns a new citation page with the dropped vehicle applied to the vehicle section. */
    applyVehicleDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel;
    /** Writes the chosen violations onto the form, a citation page each, adding the pages the extra ones need. */
    applyViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<DemoCitationFormModel>): Promise<void>;
    /** Returns a new citation page with the dropped person applied to the violator section. */
    applyViolatorDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel;
    /** Narrows the given violations to those the citation pages already carry, by statute. */
    getAppliedViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<DemoCitationFormModel>): ReadonlyArray<IViolation>;
    /** Loads the options for the violator's sex box. */
    getSexOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the state boxes. */
    getStateOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the vehicle make box. */
    getVehicleMakeOptions(): Promise<Array<IOptionValue>>;
    /** Loads the models belonging to the given make code; a blank or unrecognized code has none. */
    getVehicleModelOptions(makeCode: string): Promise<Array<IOptionValue>>;
    /** Returns the dropped person with the state turned from what arrived, a code or a name, into its code and name, clearing one the state list doesn't know. Await this before applying the drop. */
    resolvePersonDropzone(dropzone: Dropzone): Promise<Dropzone>;
    /** Returns the dropped vehicle with its make and model names turned into codes, dropping either the lists don't recognize. Await this before applying the drop. */
    resolveVehicleDropzone(dropzone: Dropzone): Promise<Dropzone>;
}

@Singleton
export class DemoCitationService implements IDemoCitationService {
    constructor(@IValueListService private readonly valueListService: IValueListService) {
    }

    applyChargeDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel {
        const section = page.getChargeSection();
        const updated = dropzone.applyTo(section, {
            [ViolationDropzoneFields.description]: section.description,
            [ViolationDropzoneFields.fine]: section.fine,
            [ViolationDropzoneFields.statute]: section.statute
        });

        // a dropped violation is on the citation exactly as a chosen one is, so its boxes lock the same way
        const locked = updated
            .set(updated.statute, lock(updated.getStatute()))
            .set(updated.description, lock(updated.getDescription()));

        return page.set(page.chargeSection, locked).setDropzone(dropzone);
    }

    applyVehicleDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel {
        const section = page.getVehicleSection();
        const updated = dropzone.applyTo(section, {
            [VehicleDropzoneFields.make]: section.make,
            [VehicleDropzoneFields.model]: section.model,
            [VehicleDropzoneFields.year]: section.year
        });

        return page.set(page.vehicleSection, updated).setDropzone(dropzone);
    }

    async applyViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<DemoCitationFormModel>): Promise<void> {
        if (!violations.length) {
            return;
        }

        const controller = controllers.getFormController();
        const schema = FormModel.getSchema<DemoCitationFormSchema>(formCtor);
        const pages = controller.form.get<PageCollection>(schema.citationPage).getPages<CitationPageModel>();

        // fills the first page with no charge, then adds pages, so picking again adds rather than rewrites
        const empty = pages.findIndex(page => page.getChargeSection().getStatute().getIsEmpty());
        const start = empty < 0 ? pages.length : empty;

        // the form controller's addPage copies the shared sections onto the new page
        for (let index = pages.length; index < start + violations.length; index++) {
            await controller.addPage(schema.citationPage);
        }

        // one stop gives one date, time and place, so every charge takes the first page's
        const source = controller.form.get<PageCollection>(schema.citationPage).getFirstPage<CitationPageModel>().getChargeSection();
        const date = source.getViolationDate().getValue();
        const time = source.getViolationTime().getValue();
        const location = source.getLocation().getValue();

        controller.update({ update: form => {
            let collection = form.get<PageCollection>(schema.citationPage);

            violations.forEach((violation, offset) => {
                const index = start + offset;
                const page = collection.pages[index] as CitationPageModel;
                const section = page.getChargeSection();

                let updated = section
                    .set(section.statute, lock(section.getStatute().setValue(violation.statute ?? violation.code)))
                    .set(section.description, lock(section.getDescription().setValue(violation.description)))
                    .set(section.violationDate, section.getViolationDate().setValue(date).setDisabled("form", true))
                    .set(section.violationTime, section.getViolationTime().setValue(time))
                    .set(section.location, section.getLocation().setValue(location));

                if (violation.fine !== undefined) {
                    updated = updated.set(updated.fine, lock(updated.getFine().setValue(violation.fine)));
                }

                collection = collection.replace(index, page.set(page.chargeSection, updated));
            });

            return form.set(schema.citationPage, collection);
        }, reason: { kind: "violations-added", codes: violations.map(violation => violation.statute ?? violation.code) } });
    }

    applyViolatorDropzone(page: CitationPageModel, dropzone: Dropzone): CitationPageModel {
        const section = page.getViolatorSection();
        const updated = dropzone.applyTo(section, {
            [PersonDropzoneFields.firstName]: section.firstName,
            [PersonDropzoneFields.lastName]: section.lastName,
            [PersonDropzoneFields.address]: section.address,
            [PersonDropzoneFields.city]: section.city,
            [PersonDropzoneFields.state]: section.state,
            [PersonDropzoneFields.zipCode]: section.zipCode
        });

        return page.set(page.violatorSection, updated).setDropzone(dropzone);
    }

    getAppliedViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<DemoCitationFormModel>): ReadonlyArray<IViolation> {
        const schema = FormModel.getSchema<DemoCitationFormSchema>(formCtor);
        const pages = controllers.getFormController().form.get<PageCollection>(schema.citationPage).getPages<CitationPageModel>();
        // in capitals, as the box keeps it
        const carried = new Set(pages.map(page => String(page.getChargeSection().getStatute().getValue()).toUpperCase()).filter(Boolean));

        return violations.filter(violation => carried.has((violation.statute ?? violation.code).toUpperCase()));
    }

    async getSexOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(DemoCitationValueListId.sex);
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

    async resolvePersonDropzone(dropzone: Dropzone): Promise<Dropzone> {
        const fields = dropzone.getFields();
        const stateField = fields[PersonDropzoneFields.state];
        const dropped = stateField?.getValue();

        // a state arrives as its code ("SC") or its name ("South Carolina")
        const state = isOptionValue(dropped) && dropped.value ? await this.valueListService.findByValueOrDescription(ValueListId.state, dropped.value) : undefined;

        return dropzone.setFields({ ...fields, [PersonDropzoneFields.state]: stateField?.setValue(state ?? { value: "", description: "" }) });
    }

    async resolveVehicleDropzone(dropzone: Dropzone): Promise<Dropzone> {
        const fields = dropzone.getFields();
        const makeField = fields[VehicleDropzoneFields.make];
        const modelField = fields[VehicleDropzoneFields.model];
        const makeValue = makeField?.getValue();
        const modelValue = modelField?.getValue();

        // the make is resolved first, since a model name is unique only under a make; a name with no code is cleared
        const make = isOptionValue(makeValue) ? await this.valueListService.findByDescription(ValueListId.vehicleMake, makeValue.description) : undefined;
        const model = make && isOptionValue(modelValue) ? await this.valueListService.findByDescription(ValueListId.vehicleModel, modelValue.description, make.value) : undefined;

        return dropzone.setFields({
            ...fields,
            [VehicleDropzoneFields.make]: makeField?.setValue(make ?? { value: "", description: "" }),
            [VehicleDropzoneFields.model]: modelField?.setValue(model ?? { value: "", description: "" })
        });
    }

    /** Copies the registry's options, so a box's list is never the value list service's own cached array. */
    private async getOptions(listId: string, parentValue?: string): Promise<Array<IOptionValue>> {
        return [...await this.valueListService.getOptions(listId, parentValue)];
    }
}

/** Returns the field disabled, which is how a box filled in from the violation list is marked as not hand-editable. */
function lock<TField extends FieldModel<TValueType>>(field: TField): TField {
    return field.setDisabled("form", true);
}
