import { isOptionValue, Dropzone, FieldModel, FormModel, FormModelConstructor, IControllerManager, IOptionValue, PageCollection, PageDefinition, PageModel, PersonDropzoneFields, SectionModel, TValueType, VehicleDropzoneFields } from "@forms/core";
import { IViolation } from "@forms/feature-violations";
import { IValueListService, ValueListId } from "@forms/value-lists";
import { createService, Singleton } from "@shrub/core";

import { FrontPageModel } from "../models/front-page/front-page";
import { TrialPageModel } from "../models/trial-page/trial-page";
import { S438FormModel } from "../models/s438-form";
import { S438FormSchema } from "../models/s438-form-schema";
import { S438ValueListId } from "../value-lists";

/** A page one charge is written on: a court citation's front pages, or a trial citation's trial pages. Their violation sections share every member a charge touches. */
type ChargePage = FrontPageModel | TrialPageModel;

/** The pages the citation's charges are written on, by which copy it is. */
function getChargePageDefinition(form: S438FormModel, formSchema: S438FormSchema): PageDefinition {
    return form.getCitationType() === "trial" ? formSchema.trialPage : formSchema.frontPage;
}

/** Returns the field disabled, which is how a box filled in from the violation list is marked as not hand-editable. */
function lock<TField extends FieldModel<TValueType>>(field: TField): TField {
    return field.setDisabled("form", true);
}

/** Whether the page carries no charge yet. Section number and description identify the charge; date and time are stamped by the form itself, so a page holding only those is still unwritten. */
function isChargeEmpty(page: ChargePage): boolean {
    const section = page.getViolationSection();

    return section.getSectionNumber().getIsEmpty() && section.getDescription().getIsEmpty();
}

export const IS438CitationService = createService<IS438CitationService>("forms-s438-citation-service");

export interface IS438CitationService {
    /** Returns a new page with the dropped person data applied to the citation's owner section. */
    applyOwnerDropzone(page: FrontPageModel, dropzone: Dropzone): FrontPageModel;
    /** Returns a new trial page with the dropped person data applied to its owner section. */
    applyTrialOwnerDropzone(page: TrialPageModel, dropzone: Dropzone): TrialPageModel;
    /** Returns a new trial page with the dropped vehicle data applied to its vehicle section. */
    applyTrialVehicleDropzone(page: TrialPageModel, dropzone: Dropzone): TrialPageModel;
    /** Returns a new trial page with the dropped violation data applied to its violation section, its boxes locked as the front page's are. */
    applyTrialViolationDropzone(page: TrialPageModel, dropzone: Dropzone): TrialPageModel;
    /** Returns a new trial page with the dropped person data applied to its violator section. */
    applyTrialViolatorDropzone(page: TrialPageModel, dropzone: Dropzone): TrialPageModel;
    /** Returns a new page with the dropped vehicle data applied to the citation's vehicle section. */
    applyVehicleDropzone(page: FrontPageModel, dropzone: Dropzone): FrontPageModel;
    /** Returns a new page with the dropped violation data applied to the citation's violation section. */
    applyViolationDropzone(page: FrontPageModel, dropzone: Dropzone): FrontPageModel;
    /** Writes the chosen violations onto the form, one page each of whichever copy it is on, and adds the pages the extra ones need. */
    applyViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<S438FormModel>): Promise<void>;
    /** Narrows the given violations to those the citation's pages already carry, front or trial. */
    getAppliedViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<S438FormModel>): ReadonlyArray<IViolation>;
    /** Loads the options for the violation location's county box. */
    getCountyOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the violator's eye color box. */
    getEyeColorOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the violator's sex box. */
    getGenderOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the violator's hair color box. */
    getHairColorOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the driver license class box. */
    getLicenseClassOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the violator's race box. */
    getRaceOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the citation's state boxes: the violator's, the license's, the plate's, the owner's and the court's. */
    getStateOptions(): Promise<Array<IOptionValue>>;
    /** Loads the options for the vehicle make box. */
    getVehicleMakeOptions(): Promise<Array<IOptionValue>>;
    /** Returns a new page with the dropped person data applied to the citation's violator section. */
    applyViolatorDropzone(page: FrontPageModel, dropzone: Dropzone): FrontPageModel;
    /** Returns the dropped person with the state turned from what arrived, a code or a name, into its code and name, clearing one the state list doesn't know. Await this before applying. */
    resolvePersonDropzone(dropzone: Dropzone): Promise<Dropzone>;
    /** Returns the dropped vehicle with its make turned from a name into its code, clearing one the list doesn't know. Await this before applying. */
    resolveVehicleDropzone(dropzone: Dropzone): Promise<Dropzone>;
}

@Singleton
export class S438CitationService implements IS438CitationService {
    constructor(@IValueListService private readonly valueListService: IValueListService) {
    }

    applyOwnerDropzone(page: FrontPageModel, dropzone: Dropzone): FrontPageModel {
        const ownerSection = page.getOwnerSection();
        const updatedSection = dropzone.applyTo(ownerSection, {
            first_name: ownerSection.firstName,
            middle_name: ownerSection.middleName,
            last_name: ownerSection.lastName,
            address: ownerSection.streetAddress,
            city: ownerSection.city,
            state: ownerSection.state,
            zip_code: ownerSection.zipCode
        });

        return page.set(page.ownerSection, updatedSection).setDropzone(dropzone);
    }

    applyTrialOwnerDropzone(page: TrialPageModel, dropzone: Dropzone): TrialPageModel {
        const ownerSection = page.getOwnerSection();
        const updatedSection = dropzone.applyTo(ownerSection, {
            first_name: ownerSection.firstName,
            middle_name: ownerSection.middleName,
            last_name: ownerSection.lastName,
            address: ownerSection.streetAddress,
            city: ownerSection.city,
            state: ownerSection.state,
            zip_code: ownerSection.zipCode
        });

        return page.set(page.ownerSection, updatedSection).setDropzone(dropzone);
    }

    applyTrialVehicleDropzone(page: TrialPageModel, dropzone: Dropzone): TrialPageModel {
        const vehicleSection = page.getVehicleSection();
        const updatedSection = dropzone.applyTo(vehicleSection, {
            make: vehicleSection.make,
            year: vehicleSection.year
        });

        return page.set(page.vehicleSection, updatedSection).setDropzone(dropzone);
    }

    applyTrialViolationDropzone(page: TrialPageModel, dropzone: Dropzone): TrialPageModel {
        const violationSection = page.getViolationSection();
        const updatedSection = dropzone.applyTo(violationSection, {
            description: violationSection.description,
            statute: violationSection.sectionNumber,
            points: violationSection.scPoints
        });

        // the trial pages carry the charges on a trial citation, so a dropped violation locks as the front page's does
        const locked = updatedSection
            .set(updatedSection.sectionNumber, lock(updatedSection.getSectionNumber()))
            .set(updatedSection.description, lock(updatedSection.getDescription()))
            .set(updatedSection.scPoints, lock(updatedSection.getScPoints()));

        return page.set(page.violationSection, locked).setDropzone(dropzone);
    }

    applyTrialViolatorDropzone(page: TrialPageModel, dropzone: Dropzone): TrialPageModel {
        const violatorSection = page.getViolatorSection();
        const updatedSection = dropzone.applyTo(violatorSection, {
            first_name: violatorSection.firstName,
            middle_name: violatorSection.middleName,
            last_name: violatorSection.lastName,
            address: violatorSection.streetAddress,
            city: violatorSection.city,
            state: violatorSection.state,
            zip_code: violatorSection.zipCode
        });

        return page.set(page.violatorSection, updatedSection).setDropzone(dropzone);
    }

    applyVehicleDropzone(page: FrontPageModel, dropzone: Dropzone): FrontPageModel {
        const vehicleSection = page.getVehicleSection();
        const updatedSection = dropzone.applyTo(vehicleSection, {
            make: vehicleSection.make,
            year: vehicleSection.year
        });

        return page.set(page.vehicleSection, updatedSection).setDropzone(dropzone);
    }

    applyViolationDropzone(page: FrontPageModel, dropzone: Dropzone): FrontPageModel {
        const violationSection = page.getViolationSection();
        const updatedSection = dropzone.applyTo(violationSection, {
            description: violationSection.description,
            statute: violationSection.sectionNumber,
            points: violationSection.scPoints
        });

        // a dropped violation is on the citation exactly as a chosen one is, so its boxes lock the same way
        const locked = updatedSection
            .set(updatedSection.sectionNumber, lock(updatedSection.getSectionNumber()))
            .set(updatedSection.description, lock(updatedSection.getDescription()))
            .set(updatedSection.scPoints, lock(updatedSection.getScPoints()));

        return page.set(page.violationSection, locked).setDropzone(dropzone);
    }

    async applyViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<S438FormModel>): Promise<void> {
        if (!violations.length) {
            return;
        }

        const controller = controllers.getFormController<S438FormModel>();
        const formSchema = FormModel.getSchema<S438FormSchema>(formCtor);
        const pageDefinition = getChargePageDefinition(controller.form, formSchema);

        const pages = controller.form.get<PageCollection>(pageDefinition).getPages<ChargePage>();

        // fills the first empty page, then adds pages, so picking again adds rather than rewrites
        const empty = pages.findIndex(page => isChargeEmpty(page));
        const start = empty < 0 ? pages.length : empty;

        // pages are added and awaited before anything is written; addPage copies the shared sections
        for (let index = pages.length; index < start + violations.length; index++) {
            await controller.addPage(pageDefinition);
        }

        // the date and time are copied from the first page, one stop giving one date and time
        const first = controller.form.get<PageCollection>(pageDefinition).getFirstPage<ChargePage>();
        const date = first.getViolationSection().getDateOfViolation().getValue();
        const time = first.getViolationSection().getTimeOfViolation().getValue();

        controller.update({ update: form => {
            let collection = form.get<PageCollection>(pageDefinition);

            violations.forEach((violation, offset) => {
                const index = start + offset;
                const page = collection.getPages<ChargePage>()[index];
                const charge = page.getViolationSection();
                // widened to the base types, since `set` can't be called on a union of the two copies' models
                const section: SectionModel = charge;
                const target: PageModel = page;

                // the charge's boxes are disabled; it is removed by deleting its page
                const updated = section
                    .set(charge.sectionNumber, lock(charge.getSectionNumber().setValue(violation.statute ?? violation.code)))
                    .set(charge.description, lock(charge.getDescription().setValue(violation.description)))
                    .set(charge.scPoints, lock(charge.getScPoints().setValue(violation.points ?? null)))
                    .set(charge.courtAppearanceRequiredYes, lock(charge.getCourtAppearanceRequiredYes().setValue(violation.requiresCourtAppearance === true)))
                    .set(charge.courtAppearanceRequiredNo, lock(charge.getCourtAppearanceRequiredNo().setValue(violation.requiresCourtAppearance === false)))
                    .set(charge.dateOfViolation, charge.getDateOfViolation().setValue(date))
                    .set(charge.timeOfViolation, charge.getTimeOfViolation().setValue(time));

                collection = collection.replace(index, target.set(page.violationSection, updated));
            });

            return form.set(pageDefinition, collection);
        }, reason: { kind: "violations-added", codes: violations.map(violation => violation.statute ?? violation.code) } });
    }

    getAppliedViolations(controllers: IControllerManager, violations: ReadonlyArray<IViolation>, formCtor: FormModelConstructor<S438FormModel>): ReadonlyArray<IViolation> {
        const form = controllers.getFormController<S438FormModel>().form;
        const pages = form.get<PageCollection>(getChargePageDefinition(form, FormModel.getSchema<S438FormSchema>(formCtor))).getPages<ChargePage>();

        // statute and description together identify a charge, as offense variants share a code; in capitals, as the boxes keep them
        const carried = new Set(pages
            .map(page => `${page.getViolationSection().getSectionNumber().getValue()}::${page.getViolationSection().getDescription().getValue()}`.toUpperCase())
            .filter(key => key !== "::"));

        return violations.filter(violation => carried.has(`${violation.statute ?? violation.code}::${violation.description}`.toUpperCase()));
    }

    async getCountyOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(S438ValueListId.county);
    }

    async getEyeColorOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(S438ValueListId.eyeColor);
    }

    async getGenderOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(S438ValueListId.gender);
    }

    async getHairColorOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(S438ValueListId.hairColor);
    }

    async getLicenseClassOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(S438ValueListId.licenseClass);
    }

    async getRaceOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(S438ValueListId.race);
    }

    async getStateOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(ValueListId.state);
    }

    async getVehicleMakeOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(ValueListId.vehicleMake);
    }

    applyViolatorDropzone(page: FrontPageModel, dropzone: Dropzone): FrontPageModel {
        const violatorSection = page.getViolatorSection();
        const updatedSection = dropzone.applyTo(violatorSection, {
            first_name: violatorSection.firstName,
            middle_name: violatorSection.middleName,
            last_name: violatorSection.lastName,
            address: violatorSection.streetAddress,
            city: violatorSection.city,
            state: violatorSection.state,
            zip_code: violatorSection.zipCode
        });

        return page.set(page.violatorSection, updatedSection).setDropzone(dropzone);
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
        const dropped = makeField?.getValue();

        const make = isOptionValue(dropped) ? await this.valueListService.findByDescription(ValueListId.vehicleMake, dropped.description) : undefined;

        return dropzone.setFields({ ...fields, [VehicleDropzoneFields.make]: makeField?.setValue(make ?? { value: "", description: "" }) });
    }

    /** Copies the registry's options before handing them out, so a box's list isn't the value list service's own cached one. */
    private async getOptions(listId: string): Promise<Array<IOptionValue>> {
        return [...await this.valueListService.getOptions(listId)];
    }
}
