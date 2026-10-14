import { ISection, FieldDefinition, FormModel, NumberFieldModel, OptionFieldModel, SectionModel, StringFieldModel } from "@forms/core";
import { DemoCitationFormSchema } from "../demo-citation-schema";

export interface IVehicleSection extends ISection {
}

export interface IVehicleSectionModel extends IVehicleSection {
}

/** The vehicle driven, the same on every page; the model list hangs off the make. */
export class VehicleSectionModel extends SectionModel implements IVehicleSectionModel {
    private schema: DemoCitationFormSchema = FormModel.getSchema<DemoCitationFormSchema>(VehicleSectionModel);

    public readonly year: FieldDefinition<NumberFieldModel> = this.schema.vehicleFields.vehicleYear;
    public readonly make: FieldDefinition<OptionFieldModel> = this.schema.vehicleFields.vehicleMake;
    public readonly model: FieldDefinition<OptionFieldModel> = this.schema.vehicleFields.vehicleModel;
    public readonly plate: FieldDefinition<StringFieldModel> = this.schema.vehicleFields.vehiclePlate;
    public readonly plateState: FieldDefinition<OptionFieldModel> = this.schema.vehicleFields.vehiclePlateState;

    public getMake(): OptionFieldModel { return this.get<OptionFieldModel>(this.make); }
    public getModel(): OptionFieldModel { return this.get<OptionFieldModel>(this.model); }
    public getPlate(): StringFieldModel { return this.get<StringFieldModel>(this.plate); }
    public getPlateState(): OptionFieldModel { return this.get<OptionFieldModel>(this.plateState); }
    public getYear(): NumberFieldModel { return this.get<NumberFieldModel>(this.year); }
}
