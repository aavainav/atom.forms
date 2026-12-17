import { isOptionValue, Dropzone, FieldModel, FormModel, FormModelConstructor, IControllerManager, IOptionValue, PageCollection, PersonDropzoneFields, TValueType, VehicleDropzoneFields, ViolationDropzoneFields } from "@forms/core";
import { IViolation } from "@forms/feature-violations";
import { IValueListService, ValueListId } from "@forms/value-lists";
import { createService, Singleton } from "@shrub/core";

import { ComplaintPageModel } from "../models/complaint-page/complaint-page";
import { OKTrafficFormModel } from "../models/traffic-form";
import { OKTrafficFormSchema } from "../models/traffic-form-schema";
import { OKTrafficValueListId } from "../value-lists";

export const IOKTrafficService = createService<IOKTrafficService>("forms-ok-traffic-service");

/** Backs the OKC traffic form, reaching every value list its option fields draw on by id. */
export interface IOKTrafficService {
    /** Returns a new complaint page with the dropped person data applied to the defendant section. */
    applyDefendantDropzone(page: ComplaintPageModel, dropzone: Dropzone): ComplaintPageModel;
    /** Returns a new complaint page with the dropped vehicle data applied to the vehicle section. */
    applyVehicleDropzone(page: ComplaintPageModel, dropzone: Dropzone): ComplaintPageModel;
    /** Returns a new complaint page with the dropped violation data applied to the violation boxes. */
    applyViolationDropzone(page: ComplaintPageModel, dropzone: Dropzone): ComplaintPageModel;
    /** Writes the chosen violations onto the form, one complaint page each, and adds the pages the extra ones need. */
    applyViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<OKTrafficFormModel>): Promise<void>;
    /** Narrows the given violations to those the complaint pages already carry. */
    getAppliedViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<OKTrafficFormModel>): ReadonlyArray<IViolation>;
    /** Loads the options for the form's county field. */
    getCountyOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the defendant's sex field. */
    getSexOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the form's state fields, which the defendant, license, vehicle, witness, owner and trailer boxes share. */
    getStateOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the vehicle make field. */
    getVehicleMakeOptions(): Promise<Array<IOptionValue>>;
    /** Loads the models belonging to the given make code; a blank or unrecognized code has none. */
    getVehicleModelOptions(makeCode: string): Promise<Array<IOptionValue>>;
    /** Loads the options every Y/N box on the form takes. */
    getYesNoOptions(): Promise<Array<IOptionValue>>;
    /** Returns the dropped vehicle with make/model turned from arrival names into stored codes, dropping either the value lists don't recognize. Await this before applying the dropzone, so a name with no code never reaches the form. */
    resolveVehicleDropzone(dropzone: Dropzone): Promise<Dropzone>;
}

@Singleton
export class OKTrafficService implements IOKTrafficService {
    constructor(@IValueListService private readonly valueListService: IValueListService) {
    }

    applyDefendantDropzone(page: ComplaintPageModel, dropzone: Dropzone): ComplaintPageModel {
        const defendantSection = page.getDefendantSection();
        const updatedSection = dropzone.applyTo(defendantSection, {
            [PersonDropzoneFields.firstName]: defendantSection.firstName,
            [PersonDropzoneFields.middleName]: defendantSection.middleName,
            [PersonDropzoneFields.lastName]: defendantSection.lastName,
            [PersonDropzoneFields.address]: defendantSection.address,
            [PersonDropzoneFields.city]: defendantSection.city,
            [PersonDropzoneFields.zipCode]: defendantSection.zipCode
        });

        return page.set(page.defendantSection, updatedSection).setDropzone(dropzone);
    }

    applyVehicleDropzone(page: ComplaintPageModel, dropzone: Dropzone): ComplaintPageModel {
        const vehicleSection = page.getVehicleSection();
        const updatedSection = dropzone.applyTo(vehicleSection, {
            [VehicleDropzoneFields.make]: vehicleSection.make,
            [VehicleDropzoneFields.model]: vehicleSection.model,
            [VehicleDropzoneFields.year]: vehicleSection.year
        });

        return page.set(page.vehicleSection, updatedSection).setDropzone(dropzone);
    }

    applyViolationDropzone(page: ComplaintPageModel, dropzone: Dropzone): ComplaintPageModel {
        const violationSection = page.getViolationSection();
        const updatedSection = dropzone.applyTo(violationSection, {
            [ViolationDropzoneFields.code]: violationSection.municipalCode,
            [ViolationDropzoneFields.statute]: violationSection.offenseCode
        });

        // a dropped violation is on the citation exactly as a chosen one is, so its boxes lock the same way
        const locked = updatedSection
            .set(updatedSection.municipalCode, lock(updatedSection.getMunicipalCode()))
            .set(updatedSection.offenseCode, lock(updatedSection.getOffenseCode()));

        return page.set(page.violationSection, locked).setDropzone(dropzone);
    }

    getAppliedViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<OKTrafficFormModel>): ReadonlyArray<IViolation> {
        const formSchema = FormModel.getSchema<OKTrafficFormSchema>(formCtor);
        const pages = controllers.getFormController().form.get<PageCollection>(formSchema.complaintPage).getPages<ComplaintPageModel>();

        // the citation prints the agency's own code in its Muni Code box, so that is what identifies a charge; in capitals, as the box keeps it
        const carried = new Set(pages.map(page => String(page.getViolationSection().getMunicipalCode().getValue()).toUpperCase()).filter(Boolean));

        return violations.filter(violation => carried.has(violation.code.toUpperCase()));
    }

    async applyViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<OKTrafficFormModel>): Promise<void> {
        if (!violations.length) {
            return;
        }

        const controller = controllers.getFormController();
        const formSchema = FormModel.getSchema<OKTrafficFormSchema>(formCtor);

        const pages = controller.form.get<PageCollection>(formSchema.complaintPage).getPages<ComplaintPageModel>();

        // fills the first empty page, then adds pages, so picking again adds rather than rewrites
        const empty = pages.findIndex(page => page.getViolationSection().getMunicipalCode().getIsEmpty() && page.getViolationSection().getOffenseCode().getIsEmpty());
        const start = empty < 0 ? pages.length : empty;

        // initialize must be awaited, since it is what creates the page's sections and registers its dropzones
        for (let index = pages.length; index < start + violations.length; index++) {
            await controller.addPage(formSchema.complaintPage);
        }

        // the date, time, county and location are copied from the first page, one stop giving one of each
        const first = controller.form.get<PageCollection>(formSchema.complaintPage).getFirstPage<ComplaintPageModel>();
        const source = first.getViolationSection();
        const date = source.getDate().getValue();
        const time = source.getTime().getValue();
        const county = source.getCounty().getValue();
        const location = source.getLocation().getValue();

        controller.update({ update: form => {
            let collection = form.get<PageCollection>(formSchema.complaintPage);

            violations.forEach((violation, offset) => {
                const index = start + offset;
                const page = collection.pages[index] as ComplaintPageModel;
                const section = page.getViolationSection();

                const updated = section
                    .set(section.municipalCode, lock(section.getMunicipalCode().setValue(violation.code)))
                    .set(section.offenseCode, lock(section.getOffenseCode().setValue(violation.statute ?? violation.code)))
                    .set(section.date, section.getDate().setValue(date))
                    .set(section.time, section.getTime().setValue(time))
                    .set(section.county, section.getCounty().setValue(county))
                    .set(section.location, section.getLocation().setValue(location));

                let result = page.set(page.violationSection, updated);

                // the description goes into the offense notes, the only place the paper has for it
                const offense = result.getOffenseSection();
                let offenseUpdated = offense.set(offense.notes, lock(offense.getNotes().setValue(violation.description)));

                if (violation.fine !== undefined) {
                    offenseUpdated = offenseUpdated.set(offense.amountDue, lock(offenseUpdated.getAmountDue().setValue(violation.fine)));
                }

                collection = collection.replace(index, result.set(result.offenseSection, offenseUpdated));
            });

            return form.set(formSchema.complaintPage, collection);
        }, reason: { kind: "violations-added", codes: violations.map(violation => violation.statute ?? violation.code) } });
    }

    async getCountyOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(OKTrafficValueListId.county);
    }

    async getSexOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(OKTrafficValueListId.sex);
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

    async getYesNoOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(OKTrafficValueListId.yesNo);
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

    /** Copies the registry's options before handing them out, so a select's list isn't the value list service's own cached one, and can't be mutated out from under the next form that asks for it. */
    private async getOptions(listId: string, parentValue?: string): Promise<Array<IOptionValue>> {
        return [...await this.valueListService.getOptions(listId, parentValue)];
    }
}

/** Returns the field disabled, which is how a box filled in from the violation list is marked as not hand-editable. */
function lock<TField extends FieldModel<TValueType>>(field: TField): TField {
    return field.setDisabled("form", true);
}
