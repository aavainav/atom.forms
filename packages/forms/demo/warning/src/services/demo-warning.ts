import { isOptionValue, Dropzone, IOptionValue, PersonDropzoneFields, VehicleDropzoneFields } from "@forms/core";
import { IValueListService, ValueListId } from "@forms/value-lists";
import { createService, Singleton } from "@shrub/core";

import { WarningPageModel } from "../models/warning-page/warning-page";
import { DemoWarningValueListId } from "../value-lists";

export const IDemoWarningService = createService<IDemoWarningService>("forms-demo-warning-service");

/** Backs the demo warning: what a drop writes, and the lists its coded boxes draw on. */
export interface IDemoWarningService {
    /** Returns a new warning page with the dropped person applied to the person section. */
    applyPersonDropzone(page: WarningPageModel, dropzone: Dropzone): WarningPageModel;
    /** Returns a new warning page with the dropped vehicle applied to the vehicle section. */
    applyVehicleDropzone(page: WarningPageModel, dropzone: Dropzone): WarningPageModel;
    /** Loads the options for the person's sex box. */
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
export class DemoWarningService implements IDemoWarningService {
    constructor(@IValueListService private readonly valueListService: IValueListService) {
    }

    applyPersonDropzone(page: WarningPageModel, dropzone: Dropzone): WarningPageModel {
        const section = page.getPersonSection();
        const updated = dropzone.applyTo(section, {
            [PersonDropzoneFields.firstName]: section.firstName,
            [PersonDropzoneFields.lastName]: section.lastName,
            [PersonDropzoneFields.address]: section.address,
            [PersonDropzoneFields.city]: section.city,
            [PersonDropzoneFields.state]: section.state,
            [PersonDropzoneFields.zipCode]: section.zipCode
        });

        return page.set(page.personSection, updated).setDropzone(dropzone);
    }

    applyVehicleDropzone(page: WarningPageModel, dropzone: Dropzone): WarningPageModel {
        const section = page.getVehicleSection();
        const updated = dropzone.applyTo(section, {
            [VehicleDropzoneFields.make]: section.make,
            [VehicleDropzoneFields.model]: section.model,
            [VehicleDropzoneFields.year]: section.year
        });

        return page.set(page.vehicleSection, updated).setDropzone(dropzone);
    }

    async getSexOptions(): Promise<Array<IOptionValue>> {
        return this.getOptions(DemoWarningValueListId.sex);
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
